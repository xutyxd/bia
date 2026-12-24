/** Pixels of a node. They are not measured: the layout and the styles (as CSS variables) share these */
export const GRAPH_SIZE = {
    width: 220,
    header: 48,
    port: 26,
    light: 22,
    /** Around the ports, and around the lights */
    padding: 8,
} as const;

/** The least the graph shrinks on its own: smaller, the names cannot be read */
export const READABLE_ZOOM = 0.6;
