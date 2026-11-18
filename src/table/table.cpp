#include <algorithm>
#include <expected>
#include <iterator>
#include <optional>
#include <string_view>

#include "error/error_message.h"

#include "table.h"

table::table::table(
	const std::string &name,
	const std::vector<std::string> &dependencies,
	const std::optional<std::string> &generator):
	table_name(name),
	dependency_names(dependencies),
	generator_url(generator)
{
}

const std::string &table::table::name() const
{
	return table_name;
}

bool table::operator<(const table &lhs, const table &rhs)
{
	return lhs.name() < rhs.name();
}

std::expected<table::table, error::error_message> table::parse_table(
	const std::string &name,
	const boost::json::object &json,
	const std::set<std::string> &tables)
{
	if (!is_valid_name(name))
	{
		return std::unexpected(
			error::error_message { error::code::invalid_table_name,
								   "Table name \"" +
									   name +
									   "\" is not 1 to " +
									   std::to_string(max_name_size) +
									   " characters of [A-Za-z0-9_ -], or is reserved." });
	}

	std::vector<std::string> dependencies;

	if (json.contains("dependencies"))
	{
		if (!json.at("dependencies").is_array())
		{
			return std::unexpected(
				error::error_message { error::code::dependency_not_found,
									   "Dependencies are not a list of table names." });
		}

		for (const auto &element : json.at("dependencies").as_array())
		{
			if (!element.is_string())
			{
				return std::unexpected(
					error::error_message { error::code::dependency_not_found,
										   "A dependency is not the name of a table." });
			}

			std::string dependency = std::string(element.as_string());

			if (tables.find(dependency) == tables.end())
			{
				return std::unexpected(
					error::error_message { error::code::dependency_not_found,
										   "Dependency \"" + dependency + "\" is not a table." });
			}

			dependencies.push_back(dependency);
		}
	}

	std::optional<std::string> generator;

	if (json.contains("generator"))
	{
		if (!json.at("generator").is_string() || !is_valid_generator(std::string(json.at("generator").as_string())))
		{
			return std::unexpected(
				error::error_message { error::code::invalid_generator, "The generator is not an http or https URL." });
		}

		generator = std::string(json.at("generator").as_string());
	}

	if (!dependencies.empty() && !generator)
	{
		return std::unexpected(
			error::error_message { error::code::invalid_generator,
								   "A table with dependencies must have a generator URL." });
	}

	return table(name, dependencies, generator);
}

table::table table::to_table(const boost::json::object &json)
{
	std::string name;
	std::vector<std::string> dependencies;

	if (json.contains("name") && json.at("name").is_string())
	{
		name = std::string(json.at("name").as_string());
	}

	if (json.contains("dependencies") && json.at("dependencies").is_array())
	{
		for (const auto &dependency : json.at("dependencies").as_array())
		{
			if (dependency.is_string())
			{
				dependencies.emplace_back(dependency.as_string());
			}
		}
	}

	std::optional<std::string> generator;

	if (json.contains("generator") && json.at("generator").is_string())
	{
		generator = std::string(json.at("generator").as_string());
	}

	return table(name, dependencies, generator);
}

boost::json::object table::table::to_json() const
{
	boost::json::array dependency_array;

	std::ranges::transform(
		dependency_names,
		std::back_inserter(dependency_array),
		[](const std::string &dependency) { return boost::json::string(dependency); });

	boost::json::object json { { "name", boost::json::string(table_name) }, { "dependencies", dependency_array } };

	if (generator_url)
	{
		json["generator"] = *generator_url;
	}

	return json;
}

bool table::is_valid_name(const std::string &name)
{
	if (name.empty() || name.size() > max_name_size || name == "default")
	{
		return false;
	}

	return std::ranges::all_of(
		name,
		[](char character)
		{
			return (character >= 'a' && character <= 'z') ||
				   (character >= 'A' && character <= 'Z') ||
				   (character >= '0' && character <= '9') ||
				   character == ' ' ||
				   character == '_' ||
				   character == '-';
		});
}

bool table::is_valid_generator(const std::string &url)
{
	const auto is_scheme = [&url](std::string_view scheme)
	{ return url.size() > scheme.size() && url.starts_with(scheme); };

	return (is_scheme("http://") || is_scheme("https://")) &&
		   std::ranges::none_of(
			   url,
			   [](char character) { return static_cast<unsigned char>(character) <= ' ' || character == '\x7f'; });
}
