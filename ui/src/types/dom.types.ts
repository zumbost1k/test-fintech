export type ElementConstructor<T extends HTMLElement> = new (...args: never[]) => T;
