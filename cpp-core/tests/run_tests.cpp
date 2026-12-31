#include <iostream>

#include "allocation.hpp"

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

int main() {
    splitsAndMergesBlocks();
    reportsWhyAllocationFailed();
    rejectsRepeatedAndUnknownProcesses();
    rejectsBadAllocationInput();
    placesTheTextbookWorkload();
    nextFitWrapsAround();
    breaksTiesByLowestAddress();

    std::cout << checks - failed << " of " << checks << " checks passed\n";
    return failed == 0 ? 0 : 1;
}
