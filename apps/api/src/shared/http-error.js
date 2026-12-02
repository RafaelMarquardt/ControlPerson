export const fail = (status, detail) => Object.assign(new Error(detail), { status });
