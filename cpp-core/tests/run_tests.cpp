#include <iostream>

#include "allocation.hpp"
#include "paging.hpp"
#include "replacement.hpp"

int checks = 0;
int failed = 0;

#define CHECK(condition)                                                        \
    do {                                                                        \
        checks++;                                                               \
        if (!(condition)) {                                                     \
            failed++;                                                           \
            std::cerr << __func__ << ":" << __LINE__ << " failed: " #condition "\n"; \
        }                                                                       \
    } while (false)

#define CHECK_REJECTED(expression)                    \
    do {                                              \
        bool rejected = false;                        \
        try {                                         \
            expression;                               \
        } catch (const InputError&) {                 \
            rejected = true;                          \
        }                                             \
        CHECK(rejected);                              \
    } while (false)

json allocate(const std::string& process, int size) {
    return {{"type", "allocate"}, {"process", process}, {"size", size}};
}

json release(const std::string& process) {
    return {{"type", "free"}, {"process", process}};
}

json allocation(const std::string& algorithm, int memorySize, const std::vector<json>& operations) {
    return runAllocation({{"algorithm", algorithm}, {"memorySize", memorySize}, {"operations", operations}});
}

void splitsAndMergesBlocks() {
    const json trace = allocation("first_fit", 100,
        {allocate("A", 30), allocate("B", 20), allocate("C", 50), release("A"), release("C"), release("B")});

    CHECK(trace["steps"][0]["blocks"].size() == 2);
    CHECK(trace["steps"][2]["stats"]["totalFree"] == 0);
    CHECK(trace["steps"][4]["stats"]["totalFree"] == 80);
    CHECK(trace["steps"][4]["stats"]["largestHole"] == 50);
    CHECK(trace["steps"][4]["stats"]["externalFragmentation"] == 30);
    CHECK(trace["steps"][5]["blocks"].size() == 1);
    CHECK(trace["summary"]["largestHole"] == 100);
}

void reportsWhyAllocationFailed() {
    const json fragmented = allocation("first_fit", 100,
        {allocate("A", 40), allocate("B", 20), release("A"), allocate("C", 60)});
    CHECK(fragmented["steps"][3]["result"] == "failed");
    CHECK(fragmented["steps"][3]["explanation"].get<std::string>().find("external fragmentation") != std::string::npos);
    CHECK(fragmented["summary"]["failures"] == 1);

    const json full = allocation("first_fit", 100, {allocate("A", 101)});
    CHECK(full["steps"][0]["explanation"].get<std::string>().find("Only 100 KB") != std::string::npos);
}

void rejectsRepeatedAndUnknownProcesses() {
    const json trace = allocation("first_fit", 100, {allocate("A", 10), allocate("A", 10), release("B")});
    CHECK(trace["steps"][1]["result"] == "rejected");
    CHECK(trace["steps"][2]["result"] == "rejected");
    CHECK(trace["summary"]["failures"] == 0);
}

void rejectsBadAllocationInput() {
    CHECK_REJECTED(allocation("quick_fit", 100, {allocate("A", 10)}));
    CHECK_REJECTED(allocation("first_fit", 0, {allocate("A", 10)}));
    CHECK_REJECTED(allocation("first_fit", 100, {allocate("A", -5)}));
    CHECK_REJECTED(allocation("first_fit", 100, {allocate("", 5)}));
    CHECK_REJECTED(allocation("first_fit", 100, {}));
    CHECK_REJECTED(allocation("first_fit", 100, {json{{"type", "resize"}, {"process", "A"}}}));
}

std::vector<json> placements(const std::string& algorithm) {
    const json trace = runAllocation({
        {"algorithm", algorithm},
        {"layout", std::vector<json>{
            {{"size", 100}}, {{"process", "S1"}, {"size", 10}},
            {{"size", 500}}, {{"process", "S2"}, {"size", 10}},
            {{"size", 200}}, {{"process", "S3"}, {"size", 10}},
            {{"size", 300}}, {{"process", "S4"}, {"size", 10}},
            {{"size", 600}}}},
        {"operations", std::vector<json>{
            allocate("P1", 212), allocate("P2", 417), allocate("P3", 112), allocate("P4", 426)}},
    });

    std::vector<json> starts;
    for (const json& step : trace["steps"]) starts.push_back(step.value("start", -1));
    return starts;
}

void placesTheTextbookWorkload() {
    CHECK(placements("first_fit") == std::vector<json>({110, 1140, 322, -1}));
    CHECK(placements("best_fit") == std::vector<json>({830, 110, 620, 1140}));
    CHECK(placements("worst_fit") == std::vector<json>({1140, 110, 1352, -1}));
    CHECK(placements("next_fit") == std::vector<json>({110, 1140, 1557, -1}));
}

void nextFitWrapsAround() {
    const json trace = allocation("next_fit", 100,
        {allocate("A", 40), allocate("B", 40), release("A"), allocate("C", 15), allocate("D", 30)});
    CHECK(trace["steps"][3]["start"] == 80);
    CHECK(trace["steps"][4]["start"] == 0);
    CHECK(trace["steps"][4]["explanation"].get<std::string>().find("wrapped") != std::string::npos);
}

void breaksTiesByLowestAddress() {
    for (const std::string algorithm : {"best_fit", "worst_fit"}) {
        const json trace = allocation(algorithm, 100,
            {allocate("A", 40), allocate("B", 20), allocate("C", 40), release("A"), release("C"), allocate("D", 10)});
        CHECK(trace["steps"][5]["start"] == 0);
    }
}

json paging(int pageSize, int tlbSize, const std::vector<json>& pageTable, const std::vector<int>& addresses) {
    return runPaging({{"pageSize", pageSize}, {"tlbSize", tlbSize}, {"pageTable", pageTable}, {"addresses", addresses}});
}

void translatesAddresses() {
    const json trace = paging(1024, 2, {5, 2, nullptr, 7}, {0, 1023, 1024, 3172, 0, 2048, 4096});
    const json& steps = trace["steps"];

    CHECK(steps[0]["physicalAddress"] == 5120);
    CHECK(steps[0]["tlb"] == "miss");
    CHECK(steps[1]["physicalAddress"] == 6143);
    CHECK(steps[1]["tlb"] == "hit");
    CHECK(steps[2]["physicalAddress"] == 2048);
    CHECK(steps[3]["physicalAddress"] == 7268);
    CHECK(steps[4]["tlb"] == "miss");
    CHECK(steps[5]["result"] == "invalid");
    CHECK(steps[6]["result"] == "invalid");
    CHECK(steps[6]["tlbEntries"].size() == 2);
    CHECK(trace["summary"] == json({{"tlbHits", 1}, {"tlbMisses", 6}, {"invalid", 2}}));
}

void tlbEvictsTheLeastRecentlyUsedPage() {
    const json trace = paging(16, 2, {1, 2, 3}, {0, 16, 0, 32, 0});
    CHECK(trace["steps"][3]["tlbEntries"][1]["page"] == 2);
    CHECK(trace["steps"][4]["tlb"] == "hit");
}

void handlesTheLargestPhysicalAddress() {
    const json trace = paging(65536, 1, {65535}, {65535});
    CHECK(trace["steps"][0]["physicalAddress"] == 4294967295);
}

void rejectsBadPagingInput() {
    CHECK_REJECTED(paging(1000, 2, {1}, {0}));
    CHECK_REJECTED(paging(1024, 0, {1}, {0}));
    CHECK_REJECTED(paging(1024, 2, {-3}, {0}));
    CHECK_REJECTED(paging(1024, 2, {1}, {-1}));
    CHECK_REJECTED(paging(1024, 2, {}, {0}));
}

const std::vector<int> BELADY = {1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5};
const std::vector<int> TEXTBOOK = {7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1};

json replacement(const std::string& algorithm, int frames, const std::vector<int>& references) {
    return runReplacement({{"algorithm", algorithm}, {"frames", frames}, {"references", references}});
}

int faults(const std::string& algorithm, int frames, const std::vector<int>& references) {
    return replacement(algorithm, frames, references)["summary"]["faults"];
}

void fifoShowsBeladysAnomaly() {
    CHECK(faults("fifo", 3, BELADY) == 9);
    CHECK(faults("fifo", 4, BELADY) == 10);
}

void countsTextbookFaults() {
    CHECK(faults("fifo", 3, TEXTBOOK) == 15);
    CHECK(faults("lru", 3, TEXTBOOK) == 12);
    CHECK(faults("optimal", 3, TEXTBOOK) == 9);
    CHECK(faults("clock", 3, TEXTBOOK) == 14);
}

void optimalLooksAhead() {
    const json trace = replacement("optimal", 3, {1, 2, 3, 4, 1, 2, 3});
    CHECK(trace["steps"][3]["evicted"] == 3);
    CHECK(trace["steps"][3]["frames"][2]["nextUse"] == nullptr);
}

void clockGivesASecondChance() {
    const json trace = replacement("clock", 3, {1, 2, 3, 4, 2, 5});
    CHECK(trace["steps"][3]["evicted"] == 1);
    CHECK(trace["steps"][3]["hand"] == 1);
    CHECK(trace["steps"][4]["frames"][1]["referenceBit"] == 1);
    CHECK(trace["steps"][5]["evicted"] == 3);
}

void handlesRepeatedReferencesAndOneFrame() {
    CHECK(faults("fifo", 3, {4, 4, 4, 4}) == 1);
    CHECK(faults("lru", 1, {1, 2, 1, 2}) == 4);
    CHECK(replacement("fifo", 3, {4, 4})["steps"][1]["frames"][1] == nullptr);
}

void rejectsBadReplacementInput() {
    CHECK_REJECTED(replacement("random", 3, {1}));
    CHECK_REJECTED(replacement("fifo", 0, {1}));
    CHECK_REJECTED(replacement("fifo", 11, {1}));
    CHECK_REJECTED(replacement("fifo", 3, {}));
    CHECK_REJECTED(replacement("fifo", 3, {-1}));
    CHECK_REJECTED(replacement("fifo", 3, std::vector<int>(501, 1)));
}

int main() {
    splitsAndMergesBlocks();
    reportsWhyAllocationFailed();
    rejectsRepeatedAndUnknownProcesses();
    rejectsBadAllocationInput();
    placesTheTextbookWorkload();
    nextFitWrapsAround();
    breaksTiesByLowestAddress();
    translatesAddresses();
    tlbEvictsTheLeastRecentlyUsedPage();
    handlesTheLargestPhysicalAddress();
    rejectsBadPagingInput();
    fifoShowsBeladysAnomaly();
    countsTextbookFaults();
    optimalLooksAhead();
    clockGivesASecondChance();
    handlesRepeatedReferencesAndOneFrame();
    rejectsBadReplacementInput();

    std::cout << checks - failed << " of " << checks << " checks passed\n";
    return failed == 0 ? 0 : 1;
}
