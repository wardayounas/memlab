CXX ?= g++
CXXFLAGS ?= -O2
CXXFLAGS += -std=c++17 -Wall -Wextra -Isrc -isystem third_party

BUILD = build
SOURCES = $(filter-out src/main.cpp,$(wildcard src/*.cpp))
OBJECTS = $(SOURCES:src/%.cpp=$(BUILD)/%.o)

all: $(BUILD)/memlab

$(BUILD)/memlab: $(BUILD)/main.o $(OBJECTS)
	$(CXX) $(CXXFLAGS) $^ -o $@

$(BUILD)/run_tests: tests/run_tests.cpp $(OBJECTS)
	$(CXX) $(CXXFLAGS) $^ -o $@

$(BUILD)/%.o: src/%.cpp $(wildcard src/*.hpp) | $(BUILD)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(BUILD):
	mkdir -p $(BUILD)

test: all $(BUILD)/run_tests
	./$(BUILD)/run_tests
	sh tests/cli.sh ./$(BUILD)/memlab

clean:
	rm -rf $(BUILD)

.PHONY: all test clean
