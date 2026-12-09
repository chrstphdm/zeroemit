/**
 * The container image of the stations (ADR 0013), built on the player's
 * machine by the CLI. Increment STATIONS_IMAGE_VERSION whenever the values
 * of the stations or the station command change, then update the levels that
 * reference the image (a test of the CLI checks them).
 */
export const STATIONS_IMAGE_VERSION = 1;

/** `localhost/`: a missing image is never pulled from Docker Hub. */
export const STATIONS_IMAGE = `localhost/zeroemit-stations:${STATIONS_IMAGE_VERSION}`;
