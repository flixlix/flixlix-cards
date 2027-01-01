/** Whether a flow has anything moving along it; null while its reading is missing. */
export const carriesPower = (flow: number | null | undefined): boolean => (flow ?? 0) > 0;
