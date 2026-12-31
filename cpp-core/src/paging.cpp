#include "paging.hpp"

#include <algorithm>
#include <vector>

namespace {

const int MAX_PAGE_SIZE = 65536;
const int MAX_FRAME = 65535;
const int MAX_ADDRESS = 2147483647;
const int MAX_TLB = 16;
const size_t MAX_PAGES = 256;
const size_t MAX_ADDRESSES = 100;
const int NOT_MAPPED = -1;

struct TlbEntry {
    int page;
    int frame;
    int lastUsed;
};

class Tlb {
public:
    explicit Tlb(size_t capacity) : capacity(capacity) {}

    int lookup(int page, int now) {
        for (TlbEntry& entry : entries) {
            if (entry.page != page) continue;
            entry.lastUsed = now;
            return entry.frame;
        }
        return NOT_MAPPED;
    }

    int insert(int page, int frame, int now) {
        if (entries.size() < capacity) {
            entries.push_back({page, frame, now});
            return NOT_MAPPED;
        }
        auto oldest = std::min_element(entries.begin(), entries.end(), [](const TlbEntry& a, const TlbEntry& b) {
            return a.lastUsed < b.lastUsed;
        });
        const int removed = oldest->page;
        *oldest = {page, frame, now};
        return removed;
    }

    json list() const {
        json result = json::array();
        for (const TlbEntry& entry : entries) {
            result.push_back({{"page", entry.page}, {"frame", entry.frame}, {"lastUsed", entry.lastUsed}});
        }
        return result;
    }

private:
    size_t capacity;
    std::vector<TlbEntry> entries;
};

std::vector<int> readPageTable(const json& workload) {
    std::vector<int> table;
    for (const json& frame : getArray(workload, "pageTable", MAX_PAGES)) {
        table.push_back(frame.is_null() ? NOT_MAPPED : toInt(frame, "frame", 0, MAX_FRAME));
    }
    return table;
}

}

json runPaging(const json& workload) {
    const int pageSize = getInt(workload, "pageSize", 2, MAX_PAGE_SIZE);
    if ((pageSize & (pageSize - 1)) != 0) throw InputError("\"pageSize\" must be a power of two.");

    const std::vector<int> pageTable = readPageTable(workload);
    Tlb tlb(getInt(workload, "tlbSize", 1, MAX_TLB));

    int hits = 0;
    int misses = 0;
    int invalid = 0;
    json steps = json::array();

    for (const json& entry : getArray(workload, "addresses", MAX_ADDRESSES)) {
        const int address = toInt(entry, "address", 0, MAX_ADDRESS);
        const int page = address / pageSize;
        const int offset = address % pageSize;
        const int now = static_cast<int>(steps.size()) + 1;
        const std::string pageName = "page " + std::to_string(page);

        std::string explanation = "Address " + std::to_string(address) + " is " + pageName + ", offset " +
                                  std::to_string(offset) + ".";
        int frame = tlb.lookup(page, now);
        const bool hit = frame != NOT_MAPPED;

        if (hit) {
            hits++;
            explanation += " The TLB already holds this page, so the page table was not read.";
        } else {
            misses++;
            explanation += " The TLB does not hold this page, so the page table was read.";
            if (static_cast<size_t>(page) < pageTable.size()) frame = pageTable[page];

            if (frame != NOT_MAPPED) {
                const int removed = tlb.insert(page, frame, now);
                explanation += " The mapping was added to the TLB";
                if (removed != NOT_MAPPED) {
                    explanation += " in place of page " + std::to_string(removed) + ", the least recently used entry";
                }
                explanation += ".";
            }
        }

        json step = {{"step", now}, {"address", address}, {"page", page}, {"offset", offset}, {"tlb", hit ? "hit" : "miss"}};
        if (frame == NOT_MAPPED) {
            invalid++;
            step["result"] = "invalid";
            step["frame"] = nullptr;
            step["physicalAddress"] = nullptr;
            explanation += static_cast<size_t>(page) < pageTable.size()
                               ? " Its entry is marked invalid, so the address cannot be translated."
                               : " The table ends at page " + std::to_string(pageTable.size() - 1) +
                                     ", so the address is outside the process.";
        } else {
            const int64_t physical = static_cast<int64_t>(frame) * pageSize + offset;
            step["result"] = "translated";
            step["frame"] = frame;
            step["physicalAddress"] = physical;
            explanation += " Physical address = " + std::to_string(frame) + " x " + std::to_string(pageSize) + " + " +
                           std::to_string(offset) + " = " + std::to_string(physical) + ".";
        }
        step["tlbEntries"] = tlb.list();
        step["explanation"] = explanation;
        steps.push_back(step);
    }

    return {{"module", "paging"},
            {"pageSize", pageSize},
            {"steps", steps},
            {"summary", {{"tlbHits", hits}, {"tlbMisses", misses}, {"invalid", invalid}}}};
}
