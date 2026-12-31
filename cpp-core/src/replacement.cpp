#include "replacement.hpp"

#include <algorithm>
#include <queue>
#include <set>
#include <vector>

namespace {

const int MAX_FRAMES = 10;
const int MAX_PAGE = 9999;
const size_t MAX_REFERENCES = 500;
const int EMPTY = -1;
const int NEVER = 0;
const std::set<std::string> ALGORITHMS = {"fifo", "lru", "optimal", "clock"};

struct Frame {
    int page = EMPTY;
    int loadedAt = 0;
    int lastUsed = 0;
    int nextUse = NEVER;
    int referenceBit = 0;
};

struct Victim {
    size_t slot;
    std::string reason;
};

std::string pageName(int page) { return "page " + std::to_string(page); }
std::string atStep(int step) { return "step " + std::to_string(step); }

class Pager {
public:
    Pager(std::string algorithm, std::vector<int> references, size_t frameCount)
        : algorithm(std::move(algorithm)), references(std::move(references)), frames(frameCount) {}

    json access(size_t index);
    size_t clockHand() const { return hand; }

private:
    std::string algorithm;
    std::vector<int> references;
    std::vector<Frame> frames;
    std::queue<size_t> loadOrder;
    size_t hand = 0;

    Victim chooseVictim();
    Victim fifoVictim();
    Victim lruVictim();
    Victim optimalVictim();
    Victim clockVictim();
    int findNextUse(size_t index) const;
    json listFrames() const;
};

Victim Pager::chooseVictim() {
    if (algorithm == "fifo") return fifoVictim();
    if (algorithm == "lru") return lruVictim();
    if (algorithm == "optimal") return optimalVictim();
    return clockVictim();
}

Victim Pager::fifoVictim() {
    const size_t slot = loadOrder.front();
    loadOrder.pop();
    return {slot, "FIFO evicted " + pageName(frames[slot].page) + " because it was loaded first, at " +
                      atStep(frames[slot].loadedAt) + "."};
}

Victim Pager::lruVictim() {
    const auto oldest = std::min_element(frames.begin(), frames.end(), [](const Frame& a, const Frame& b) {
        return a.lastUsed < b.lastUsed;
    });
    return {static_cast<size_t>(oldest - frames.begin()),
            "LRU evicted " + pageName(oldest->page) + " because it has gone unused the longest, since " +
                atStep(oldest->lastUsed) + "."};
}

Victim Pager::optimalVictim() {
    size_t slot = 0;
    for (size_t i = 0; i < frames.size(); i++) {
        if (frames[i].nextUse == NEVER) {
            return {i, "Optimal evicted " + pageName(frames[i].page) + " because it is never used again."};
        }
        if (frames[i].nextUse > frames[slot].nextUse) slot = i;
    }
    return {slot, "Optimal evicted " + pageName(frames[slot].page) + " because its next use, at " +
                      atStep(frames[slot].nextUse) + ", is the furthest away."};
}

Victim Pager::clockVictim() {
    std::string cleared;
    while (frames[hand].referenceBit == 1) {
        frames[hand].referenceBit = 0;
        cleared += (cleared.empty() ? "" : ", ") + std::to_string(frames[hand].page);
        hand = (hand + 1) % frames.size();
    }
    const std::string start = cleared.empty() ? "The clock hand" : "The clock hand cleared the reference bit of " + cleared + " and";
    return {hand, start + " evicted " + pageName(frames[hand].page) + " because its reference bit was 0."};
}

int Pager::findNextUse(size_t index) const {
    const auto next = std::find(references.begin() + index + 1, references.end(), references[index]);
    return next == references.end() ? NEVER : static_cast<int>(next - references.begin()) + 1;
}

json Pager::listFrames() const {
    json list = json::array();
    for (const Frame& frame : frames) {
        if (frame.page == EMPTY) {
            list.push_back(nullptr);
            continue;
        }
        json item = {{"page", frame.page}};
        if (algorithm == "fifo") item["loadedAt"] = frame.loadedAt;
        if (algorithm == "lru") item["lastUsed"] = frame.lastUsed;
        if (algorithm == "optimal") item["nextUse"] = frame.nextUse == NEVER ? json(nullptr) : json(frame.nextUse);
        if (algorithm == "clock") item["referenceBit"] = frame.referenceBit;
        list.push_back(item);
    }
    return list;
}

json Pager::access(size_t index) {
    const int page = references[index];
    const int now = static_cast<int>(index) + 1;
    auto frame = std::find_if(frames.begin(), frames.end(), [&](const Frame& f) { return f.page == page; });

    json step = {{"step", now}, {"page", page}, {"hit", frame != frames.end()}};
    std::string explanation = "Page " + std::to_string(page);
    json evicted = nullptr;

    if (frame != frames.end()) {
        frame->lastUsed = now;
        frame->nextUse = findNextUse(index);
        frame->referenceBit = 1;
        explanation += " is already in frame " + std::to_string(frame - frames.begin()) + ", so this is a hit.";
        if (algorithm == "fifo") explanation += " A hit does not change the FIFO order.";
        if (algorithm == "lru") explanation += " It is now the most recently used page.";
        if (algorithm == "clock") explanation += " Its reference bit is set to 1.";
    } else {
        explanation += " is not in memory, so this is a page fault. ";
        frame = std::find_if(frames.begin(), frames.end(), [](const Frame& f) { return f.page == EMPTY; });

        if (frame != frames.end()) {
            explanation += "Frame " + std::to_string(frame - frames.begin()) + " was empty, so nothing was evicted.";
        } else {
            const Victim victim = chooseVictim();
            frame = frames.begin() + victim.slot;
            evicted = frame->page;
            explanation += victim.reason;
        }
        *frame = {page, now, now, findNextUse(index), 1};
        const size_t slot = frame - frames.begin();
        loadOrder.push(slot);
        hand = (slot + 1) % frames.size();
    }

    step["slot"] = frame - frames.begin();
    step["evicted"] = evicted;
    step["frames"] = listFrames();
    step["explanation"] = explanation;
    return step;
}

}

json runReplacement(const json& workload) {
    const std::string algorithm = getText(workload, "algorithm", 20);
    if (!ALGORITHMS.count(algorithm)) throw InputError("Unknown replacement algorithm \"" + algorithm + "\".");

    const int frameCount = getInt(workload, "frames", 1, MAX_FRAMES);
    std::vector<int> references;
    for (const json& page : getArray(workload, "references", MAX_REFERENCES)) {
        references.push_back(toInt(page, "page", 0, MAX_PAGE));
    }

    Pager pager(algorithm, references, frameCount);
    json steps = json::array();
    int hits = 0;
    for (size_t i = 0; i < references.size(); i++) {
        steps.push_back(pager.access(i));
        if (algorithm == "clock") steps.back()["hand"] = pager.clockHand();
        if (steps.back()["hit"]) hits++;
        steps.back()["hits"] = hits;
        steps.back()["faults"] = static_cast<int>(i) + 1 - hits;
    }

    return {{"module", "replacement"},
            {"algorithm", algorithm},
            {"frames", frameCount},
            {"steps", steps},
            {"summary", {{"hits", hits}, {"faults", static_cast<int>(references.size()) - hits}}}};
}
