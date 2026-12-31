#include <iostream>
#include <unistd.h>

#include "allocation.hpp"
#include "input.hpp"
#include "io.hpp"
#include "paging.hpp"
#include "replacement.hpp"

const size_t INPUT_LIMIT = 256 * 1024;

json simulate(const json& workload) {
    const std::string module = getText(workload, "module", 20);
    if (module == "allocation") return runAllocation(workload);
    if (module == "paging") return runPaging(workload);
    if (module == "replacement") return runReplacement(workload);
    throw InputError("Unknown module \"" + module + "\".");
}

int main() {
    try {
        const json workload = json::parse(readAll(STDIN_FILENO, INPUT_LIMIT));
        writeAll(STDOUT_FILENO, simulate(workload).dump() + "\n");
        return 0;
    } catch (const json::parse_error&) {
        std::cerr << "Workload is not valid JSON.\n";
        return 2;
    } catch (const InputError& error) {
        std::cerr << error.what() << "\n";
        return 2;
    } catch (const std::exception& error) {
        std::cerr << "Engine error: " << error.what() << "\n";
        return 1;
    }
}
