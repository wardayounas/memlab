#pragma once

#include <stdexcept>
#include <string>

#include "json.hpp"

using json = nlohmann::ordered_json;

struct InputError : std::runtime_error {
    using std::runtime_error::runtime_error;
};

const json& getField(const json& object, const std::string& key);
int getInt(const json& object, const std::string& key, int min, int max);
std::string getText(const json& object, const std::string& key, size_t maxLength);
const json& getArray(const json& object, const std::string& key, size_t maxLength);
int toInt(const json& value, const std::string& name, int min, int max);
