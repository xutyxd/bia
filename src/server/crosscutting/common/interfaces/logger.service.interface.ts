/** Searchable data of a line. `error` can be anything that was thrown: it is written as `error_*` */
export type LogFields = Record<string, unknown> & { error?: unknown };

/** One line per call in stdout, for whatever collects the logs of the container */
export interface ILoggerService {
    info: (message: string, fields?: LogFields) => void;
    warn: (message: string, fields?: LogFields) => void;
    error: (message: string, fields?: LogFields) => void;
    /** Who did what. Always written, whatever `LOG_LEVEL` is */
    audit: (message: string, fields: LogFields) => void;
}
