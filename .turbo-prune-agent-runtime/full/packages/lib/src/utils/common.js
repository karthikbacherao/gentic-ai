
/**
 * Maps and converts a list of objects from one field name to another, with an optional transformer.
 * @param {Array<Object>} data - The list of objects to be converted.
 * @param {Object} fieldMapping - A mapping of source field names to target field names (e.g., { oldField: "newField" }).
 * @param {Function} transformer - A callback function to transform the field value. 
 *        Takes three arguments: (value, oldField, newField) and returns the transformed value.
 *        If no transformer is provided, the original value is used.
 * @returns {Array<Object>} - A new list of objects with renamed fields and transformed values.
 * 
 * // Example Usage:
 * const inputData = [
 *   { firstName: "John", lastName: "Doe", age: 30 },
 *   { firstName: "Jane", lastName: "Smith", age: 25 },
 * ];
 * 
 * const fieldMapping = {
 *   firstName: "first_name",
 *   lastName: "last_name",
 *   age: "years_old",
 * };
 * 
 * // Transformer to capitalize string fields
 * const transformer = (value, oldField) => {
 *   if (typeof value === "string") {
 *     return value.toUpperCase(); // Capitalize all strings
 *   }
 *   return value; // Return unchanged for non-strings
 * };
 * 
 * const convertedData = mapAndConvertFields(inputData, fieldMapping, transformer);
 * console.log(convertedData);
 * Output:
 * [
 *   { first_name: "JOHN", last_name: "DOE", years_old: 30 },
 *   { first_name: "JANE", last_name: "SMITH", years_old: 25 }
 * ]
 */
function transformFields(data, fieldMapping, transformer = (value) => value) {
  return data.map(item => {
    const mappedObject = {};
    for (const [newField, oldField] of Object.entries(fieldMapping)) {
      if (oldField in item) {
        // Apply the transformer to the value
        mappedObject[newField] = transformer(item[oldField], oldField, newField);
      }
    }
    return mappedObject;
  });
}

/**
 * Maps and converts a list of objects from one field name to another.
 * @param {Array<Object>} data - The list of objects to be converted.
 * @param {Object} fieldMapping - A mapping of source field names to target field names (e.g., { oldField: "newField" }).
 * @returns {Array<Object>} - A new list of objects with renamed fields.
 *
 * Example Usage:
 * const inputData = [
 *   { firstName: "John", lastName: "Doe", age: 30 },
 *   { firstName: "Jane", lastName: "Smith", age: 25 },
 * ];
 * 
 * const fieldMapping = {
 *   firstName: "first_name",
 *   lastName: "last_name",
 *   age: "years_old",
 * };
 * 
 * const convertedData = mapAndConvertFields(inputData, fieldMapping);
 * console.log(convertedData);
 */
function convertFields(data, fieldMapping) {
  return data.map(item => {
    const mappedObject = {};
    for (const [oldField, newField] of Object.entries(fieldMapping)) {
      if (oldField in item) {
        mappedObject[newField] = item[oldField];
      }
    }
    return mappedObject;
  });
}

function groupByToMap(array, key) {
  return array.reduce((map, item) => {
    const groupKey = typeof key === 'function' ? key(item) : item[key];
    if (!map.has(groupKey)) {
      map.set(groupKey, []);
    }
    map.get(groupKey).push(item);
    return map;
  }, new Map());
}

function iterateGroupedMenu(menuItems, sectionName) {
  const grouped = groupByToMap(menuItems, sectionName);

  grouped.forEach((items, section) => {
    console.log(`Section: ${section}`);
    items.forEach((item) => {
      console.log(`  - ${item.name} (${item.url})`);
    });
  });
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
}

export { groupByToMap, convertFields, transformFields, formatDate };
