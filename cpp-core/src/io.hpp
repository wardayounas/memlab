#pragma once

#include <string>

std::string readAll(int fd, size_t limit);
void writeAll(int fd, const std::string& text);
