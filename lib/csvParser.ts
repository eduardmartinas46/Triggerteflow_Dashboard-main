import Papa from 'papaparse';

export interface CSVParseResult<T = any> {
    data: T[];
    headers: string[];
    error: string | null;
    rowCount: number;
}

export interface CSVValidationOptions {
    requiredColumns: string[];
    maxRows?: number;
    sampleSize?: number;
}

/**
 * Parse CSV file to JSON with header detection
 */
export async function parseCSV<T = any>(file: File): Promise<CSVParseResult<T>> {
    return new Promise((resolve) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            dynamicTyping: true,
            complete: (results) => {
                const headers = results.meta.fields || [];
                const data = results.data as T[];

                resolve({
                    data,
                    headers,
                    error: null,
                    rowCount: data.length
                });
            },
            error: (error) => {
                resolve({
                    data: [],
                    headers: [],
                    error: error.message,
                    rowCount: 0
                });
            }
        });
    });
}

/**
 * Validate CSV has required columns
 */
export function validateCSVColumns(
    headers: string[],
    requiredColumns: string[]
): { isValid: boolean; missingColumns: string[] } {
    const normalizedHeaders = headers.map(h => h.toLowerCase().trim());
    const normalizedRequired = requiredColumns.map(c => c.toLowerCase().trim());

    const missingColumns = normalizedRequired.filter(
        required => !normalizedHeaders.some(header => header.includes(required))
    );

    return {
        isValid: missingColumns.length === 0,
        missingColumns
    };
}

/**
 * Sample large CSV files intelligently
 * Takes first N rows to reduce API costs
 */
export function sampleCSVData<T>(data: T[], maxRows: number = 100): T[] {
    if (data.length <= maxRows) {
        return data;
    }

    // Take first maxRows rows
    return data.slice(0, maxRows);
}

/**
 * Convert CSV data to formatted string for OpenAI
 */
/**
 * Convert CSV data to formatted string for OpenAI
 * Optionally filters to only include specific columns to save tokens
 */
export function formatCSVForAI(
    data: any[],
    headers: string[],
    maxRows: number = 100,
    includeColumns?: string[]
): string {
    let sampledData = sampleCSVData(data, maxRows);

    // Filter columns if specified (Token Optimization)
    if (includeColumns && includeColumns.length > 0) {
        sampledData = sampledData.map(row => {
            const filteredRow: any = {};
            // Create a map of normalized headers in the row to original keys
            const rowKeys = Object.keys(row);

            includeColumns.forEach(requiredCol => {
                const normalizedRequired = requiredCol.toLowerCase().trim();
                // Find the matching key in the row (fuzzy match)
                const matchedKey = rowKeys.find(k => k.toLowerCase().trim().includes(normalizedRequired));

                if (matchedKey) {
                    filteredRow[matchedKey] = row[matchedKey];
                }
            });
            return filteredRow;
        });
    }

    // Create a formatted table
    let formatted = `CSV Data (${sampledData.length} rows shown, ${data.length} total):\n\n`;
    const displayHeaders = includeColumns ? includeColumns : headers;
    formatted += `Headers: ${displayHeaders.join(', ')}\n\n`;

    // Add sample rows in JSON format for better parsing
    formatted += 'Sample Data:\n';
    formatted += JSON.stringify(sampledData, null, 2);

    return formatted;
}

/**
 * Validate and parse CSV with all checks
 */
export async function validateAndParseCSV<T = any>(
    file: File,
    options: CSVValidationOptions
): Promise<CSVParseResult<T>> {
    // Parse CSV
    const parseResult = await parseCSV<T>(file);

    if (parseResult.error) {
        return parseResult;
    }

    // Validate columns
    const validation = validateCSVColumns(parseResult.headers, options.requiredColumns);

    if (!validation.isValid) {
        return {
            ...parseResult,
            error: `Missing required columns: ${validation.missingColumns.join(', ')}`
        };
    }

    // Apply sampling if needed
    if (options.sampleSize && parseResult.data.length > options.sampleSize) {
        return {
            ...parseResult,
            data: sampleCSVData(parseResult.data, options.sampleSize)
        };
    }

    return parseResult;
}
