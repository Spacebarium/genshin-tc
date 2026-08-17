/**
 * Removes trailing zeroes only.
 *
 * Parameter positions are meaningful, so interior zeroes must be preserved.
 *
 * [0.2, 0, 5, 0, 0] -> [0.2, 0, 5]
 */
export function trimParams(params: readonly number[]): number[] {
  let end = params.length;

  while (end > 0 && params[end - 1] === 0) {
    end--;
  }

  return params.slice(0, end);
}

/**
 * Transposes level-based param rows into:
 *
 * params[paramIndex][level]
 *
 * Output is sentinel-first on the level dimension:
 *
 * params[0][1] = parameter 0 at talent level 1
 * params[0][10] = parameter 0 at talent level 10
 *
 * The raw row's actual `level` value is used rather than assuming rows are
 * contiguous or already correctly ordered.
 */
export function transposeLevelledParams(
  rows: readonly {
    level: number;
    paramList: readonly number[];
  }[],
): number[][] {
  if (rows.length === 0) return [];

  const trimmedRows = rows.map((row) => ({
    level: row.level,
    params: trimParams(row.paramList),
  }));

  const paramCount = Math.max(0, ...trimmedRows.map((row) => row.params.length));

  return Array.from({ length: paramCount }, (_, paramIndex) => {
    const values: number[] = [-1];

    for (const row of trimmedRows) {
      values[row.level] = row.params[paramIndex] ?? 0;
    }

    return values;
  });
}
