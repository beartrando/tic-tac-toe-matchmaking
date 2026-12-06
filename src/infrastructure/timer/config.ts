export const createdTimeoutConfig = {
    /** Created-баттл без обновлений дольше этого (сек) считается брошенным. */
    timeoutSeconds: Number(process.env.MATCHMAKING_CREATED_TIMEOUT_SECONDS ?? 180),
    /** Как часто искать брошенные Created-баттлы (сек). */
    sweepSeconds: Number(process.env.MATCHMAKING_CREATED_SWEEP_SECONDS ?? 10),
};

export default createdTimeoutConfig;
