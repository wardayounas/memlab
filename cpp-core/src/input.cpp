#include "input.hpp"

const json& getField(const json& object, const std::string& key) {
    if (!object.is_object()) throw InputError("Expected an object with \"" + key + "\".");
    auto field = object.find(key);
    if (field == object.end()) throw InputError("\"" + key + "\" is required.");
    return *field;
}

int toInt(const json& value, const std::string& name, int min, int max) {
    const std::string range = std::to_string(min) + " to " + std::to_string(max);
    const InputError error("\"" + name + "\" must be a whole number from " + range + ".");

    if (!value.is_number_integer()) throw error;
    if (value.is_number_unsigned() && value.get<uint64_t>() > static_cast<uint64_t>(max)) throw error;

    const int64_t number = value.get<int64_t>();
    if (number < min || number > max) throw error;
    return static_cast<int>(number);
}

int getInt(const json& object, const std::string& key, int min, int max) {
    return toInt(getField(object, key), key, min, max);
}

std::string getText(const json& object, const std::string& key, size_t maxLength) {
    const json& value = getField(object, key);
    if (!value.is_string()) throw InputError("\"" + key + "\" must be text.");

    const std::string text = value.get<std::string>();
    if (text.empty() || text.size() > maxLength) {
        throw InputError("\"" + key + "\" must be 1 to " + std::to_string(maxLength) + " characters.");
    }
    return text;
}

const json& getArray(const json& object, const std::string& key, size_t maxLength) {
    const json& value = getField(object, key);
    if (!value.is_array() || value.empty() || value.size() > maxLength) {
        throw InputError("\"" + key + "\" must be a list of 1 to " + std::to_string(maxLength) + " items.");
    }
    return value;
}
