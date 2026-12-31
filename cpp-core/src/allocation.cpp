#include "allocation.hpp"

#include <algorithm>
#include <list>
#include <set>
#include <vector>

namespace {

const int MAX_MEMORY = 1048576;
const size_t MAX_OPERATIONS = 100;
const size_t MAX_LAYOUT = 50;
const size_t MAX_NAME = 12;
const std::set<std::string> ALGORITHMS = {"first_fit", "best_fit", "worst_fit", "next_fit"};

struct Block {
    int start;
    int size;
    std::string process;

    bool isFree() const { return process.empty(); }
    int end() const { return start + size; }
};

using Position = std::list<Block>::iterator;

std::string kb(int size) { return std::to_string(size) + " KB"; }

class Memory {
public:
    Memory(std::list<Block> layout, std::string algorithm)
        : blocks(std::move(layout)), algorithm(std::move(algorithm)) {}

    json allocate(const std::string& process, int size);
    json release(const std::string& process);
    json listBlocks() const;
    json stats() const;
    int nextFitCursor() const { return cursor; }

private:
    std::list<Block> blocks;
    std::string algorithm;
    int cursor = 0;
    int failures = 0;

    Position find(const std::string& process);
    std::vector<Position> searchOrder();
    bool isBetter(const Block& hole, const Block& chosen) const;
    std::string explainChoice(const Block& hole, size_t examined) const;
    std::string explainFailure(int size) const;
};

Position Memory::find(const std::string& process) {
    return std::find_if(blocks.begin(), blocks.end(),
                        [&](const Block& block) { return block.process == process; });
}

std::vector<Position> Memory::searchOrder() {
    std::vector<Position> order;
    for (Position block = blocks.begin(); block != blocks.end(); ++block) order.push_back(block);

    if (algorithm == "next_fit") {
        auto resume = std::find_if(order.begin(), order.end(),
                                   [&](Position block) { return block->end() > cursor; });
        std::rotate(order.begin(), resume, order.end());
    }
    return order;
}

bool Memory::isBetter(const Block& hole, const Block& chosen) const {
    if (algorithm == "best_fit") return hole.size < chosen.size;
    if (algorithm == "worst_fit") return hole.size > chosen.size;
    return false;
}

std::string Memory::explainChoice(const Block& hole, size_t examined) const {
    const std::string found = kb(hole.size) + " at address " + std::to_string(hole.start) + ".";
    const std::string compared =
        examined == 1 ? "checked the only hole" : "compared all " + std::to_string(examined) + " holes";

    if (algorithm == "best_fit") return "Best Fit " + compared + " and took the smallest that is big enough: " + found;
    if (algorithm == "worst_fit") return "Worst Fit " + compared + " and took the largest: " + found;
    if (algorithm == "next_fit") {
        return "Next Fit resumed at address " + std::to_string(cursor) +
               (hole.end() <= cursor ? ", wrapped around to the start" : "") +
               " and took the next hole that is big enough: " + found;
    }
    return "First Fit searched from address 0 and took the first hole that is big enough: " + found;
}

std::string Memory::explainFailure(int size) const {
    const json now = stats();
    const int totalFree = now["totalFree"];
    const int largestHole = now["largestHole"];

    if (totalFree < size) {
        return "Only " + kb(totalFree) + " is free in total, so " + kb(size) + " cannot fit.";
    }
    return "No single hole can hold " + kb(size) + ". " + kb(totalFree) +
           " is free in total but the largest hole is " + kb(largestHole) +
           ", so external fragmentation blocks the request.";
}

json Memory::allocate(const std::string& process, int size) {
    if (find(process) != blocks.end()) {
        return {{"result", "rejected"},
                {"explanation", process + " is already in memory. Free it before allocating it again."}};
    }

    json examined = json::array();
    Position chosen = blocks.end();

    for (Position block : searchOrder()) {
        if (!block->isFree()) continue;
        examined.push_back({{"start", block->start}, {"size", block->size}, {"fits", block->size >= size}});
        if (block->size < size) continue;
        if (chosen == blocks.end() || isBetter(*block, *chosen)) chosen = block;
        if (algorithm == "first_fit" || algorithm == "next_fit") break;
    }

    if (chosen == blocks.end()) {
        failures++;
        return {{"result", "failed"}, {"examined", examined}, {"explanation", explainFailure(size)}};
    }

    std::string explanation = explainChoice(*chosen, examined.size());
    const int start = chosen->start;
    const int left = chosen->size - size;

    if (left > 0) {
        blocks.insert(std::next(chosen), Block{start + size, left, ""});
        explanation += " The hole was split and " + kb(left) + " stays free.";
    } else {
        explanation += " It is an exact fit, so no hole is left over.";
    }
    chosen->size = size;
    chosen->process = process;
    cursor = chosen->end();

    return {{"result", "allocated"}, {"start", start}, {"examined", examined}, {"explanation", explanation}};
}

json Memory::release(const std::string& process) {
    Position block = find(process);
    if (block == blocks.end()) {
        return {{"result", "rejected"}, {"explanation", process + " is not in memory, so there is nothing to free."}};
    }

    std::string explanation = process + " released " + kb(block->size) + " at address " +
                              std::to_string(block->start) + ".";
    block->process.clear();

    int merged = 0;
    Position next = std::next(block);
    if (next != blocks.end() && next->isFree()) {
        block->size += next->size;
        blocks.erase(next);
        merged++;
    }
    if (block != blocks.begin() && std::prev(block)->isFree()) {
        Position previous = std::prev(block);
        previous->size += block->size;
        blocks.erase(block);
        block = previous;
        merged++;
    }

    if (merged == 0) {
        explanation += " Neither neighbour is free, so nothing was merged.";
    } else {
        explanation += merged == 1 ? " It merged with the free hole next to it"
                                   : " It merged with the free holes on both sides";
        explanation += " into one hole of " + kb(block->size) + ".";
    }
    return {{"result", "freed"}, {"start", block->start}, {"explanation", explanation}};
}

json Memory::listBlocks() const {
    json list = json::array();
    for (const Block& block : blocks) {
        list.push_back({{"start", block.start},
                        {"size", block.size},
                        {"process", block.isFree() ? json(nullptr) : json(block.process)}});
    }
    return list;
}

json Memory::stats() const {
    int totalFree = 0;
    int largestHole = 0;
    int holes = 0;

    for (const Block& block : blocks) {
        if (!block.isFree()) continue;
        holes++;
        totalFree += block.size;
        largestHole = std::max(largestHole, block.size);
    }
    return {{"totalFree", totalFree},
            {"largestHole", largestHole},
            {"externalFragmentation", totalFree - largestHole},
            {"holes", holes},
            {"failures", failures}};
}

std::list<Block> readLayout(const json& workload) {
    if (!workload.contains("layout")) {
        return {Block{0, getInt(workload, "memorySize", 1, MAX_MEMORY), ""}};
    }

    std::list<Block> layout;
    int start = 0;
    for (const json& entry : getArray(workload, "layout", MAX_LAYOUT)) {
        const int size = getInt(entry, "size", 1, MAX_MEMORY - start);
        const std::string process = entry.contains("process") ? getText(entry, "process", MAX_NAME) : "";
        const bool repeated = std::any_of(layout.begin(), layout.end(), [&](const Block& block) {
            return !process.empty() && block.process == process;
        });
        if (repeated) throw InputError("\"" + process + "\" appears twice in the starting layout.");

        if (process.empty() && !layout.empty() && layout.back().isFree()) {
            layout.back().size += size;
        } else {
            layout.push_back({start, size, process});
        }
        start += size;
    }
    return layout;
}

}

json runAllocation(const json& workload) {
    const std::string algorithm = getText(workload, "algorithm", 20);
    if (!ALGORITHMS.count(algorithm)) throw InputError("Unknown allocation algorithm \"" + algorithm + "\".");

    Memory memory(readLayout(workload), algorithm);
    json trace = {{"module", "allocation"}, {"algorithm", algorithm}};
    trace["initial"] = {{"blocks", memory.listBlocks()}, {"stats", memory.stats()}};
    trace["steps"] = json::array();

    for (const json& operation : getArray(workload, "operations", MAX_OPERATIONS)) {
        const std::string type = getText(operation, "type", 10);
        const std::string process = getText(operation, "process", MAX_NAME);
        json step = {{"step", trace["steps"].size() + 1}, {"type", type}, {"process", process}};

        if (type == "allocate") {
            const int size = getInt(operation, "size", 1, MAX_MEMORY);
            step["size"] = size;
            step.update(memory.allocate(process, size));
        } else if (type == "free") {
            step.update(memory.release(process));
        } else {
            throw InputError("Operation type must be \"allocate\" or \"free\".");
        }

        step["blocks"] = memory.listBlocks();
        step["stats"] = memory.stats();
        if (algorithm == "next_fit") step["cursor"] = memory.nextFitCursor();
        trace["steps"].push_back(step);
    }

    trace["summary"] = memory.stats();
    return trace;
}
