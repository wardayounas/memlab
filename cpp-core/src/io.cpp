#include "io.hpp"

#include <cerrno>
#include <cstring>
#include <stdexcept>
#include <unistd.h>

#include "input.hpp"

std::string readAll(int fd, size_t limit) {
    std::string text;
    char buffer[4096];

    while (true) {
        ssize_t count = read(fd, buffer, sizeof buffer);
        if (count == 0) return text;
        if (count < 0) {
            if (errno == EINTR) continue;
            throw std::runtime_error(std::string("read failed: ") + std::strerror(errno));
        }
        text.append(buffer, count);
        if (text.size() > limit) throw InputError("Workload is larger than the allowed size.");
    }
}

void writeAll(int fd, const std::string& text) {
    size_t sent = 0;

    while (sent < text.size()) {
        ssize_t count = write(fd, text.data() + sent, text.size() - sent);
        if (count < 0) {
            if (errno == EINTR) continue;
            throw std::runtime_error(std::string("write failed: ") + std::strerror(errno));
        }
        sent += count;
    }
}
