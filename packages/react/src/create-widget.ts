"use client";

import {
  type CSSProperties,
  createElement,
  type ForwardRefExoticComponent,
  forwardRef,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useCallback,
  useEffect,
  useRef,
} from "react";

/** Props every widget accepts. */
export interface WidgetBaseProps {
  /** Accent colour as a hex value, for example "#2563eb". */
  accent?: string;
  /** "dark" for a dark background. */
  theme?: "light" | "dark";
  /** Set to false to remove the small "Free learning tools by TaleemSquare" footer. Default true. */
  attribution?: boolean;
  className?: string;
  style?: CSSProperties;
  id?: string;
  /** Shown only until the widget loads, and when scripts are off. */
  children?: ReactNode;
}

type Serializable = string | number | boolean | readonly (string | number)[] | undefined | null;

let loading: Promise<void> | undefined;

/**
 * Loads @taleemsquare/widgets and registers its custom elements. Does nothing on the server, so
 * server rendering never touches browser-only classes. Safe to call many times.
 */
export function registerWidgets(): Promise<void> {
  if (typeof window === "undefined" || typeof customElements === "undefined") {
    return Promise.resolve();
  }
  loading ??= import("@taleemsquare/widgets").then((m) => {
    m.defineAll();
  });
  return loading;
}

function serialize(prop: string, value: Serializable): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (prop === "attribution") return value === false ? "off" : undefined;
  if (prop === "tutoringHelp") return value === true ? "on" : undefined;
  if (typeof value === "boolean") return value ? "true" : undefined;
  if (Array.isArray(value)) return value.join(",");
  return String(value);
}

export interface WidgetDefinition {
  /** The custom element, for example "ts-fraction-calculator". */
  tag: string;
  /** Props that become attributes, by their attribute name. */
  attributes: Record<string, string>;
  /**
   * Attributes the element only reads when it is created. When one of these props changes the
   * element is created again, so the new value always shows.
   */
  remountOn?: readonly string[];
}

export interface CompleteEventProps<Detail> {
  /** Called when the person finishes the quiz or check. Nothing is sent anywhere by the widget. */
  onComplete?: (event: CustomEvent<Detail>) => void;
}

export const COMPLETE_EVENT = "ts-complete";

/**
 * Builds a React component for one widget. The component renders the custom element, registers
 * the elements on the client only, forwards its ref to the element and turns the `ts-complete`
 * event into an `onComplete` prop.
 */
export function createWidget<Props extends WidgetBaseProps>(
  definition: WidgetDefinition,
): ForwardRefExoticComponent<Props & RefAttributes<HTMLElement>> {
  const { tag, attributes, remountOn = [] } = definition;
  // biome-ignore lint/correctness/noComponentHookFactories: a factory called once per widget at module load, never during a render
  const Widget = forwardRef<
    HTMLElement,
    Props & { onComplete?: (event: CustomEvent<unknown>) => void }
  >((props, ref) => {
    const handler = useRef(props.onComplete);
    handler.current = props.onComplete;
    const node = useRef<HTMLElement | null>(null);
    const listener = useRef((event: Event) => handler.current?.(event as CustomEvent<unknown>));

    useEffect(() => {
      void registerWidgets();
    }, []);

    const setRef = useCallback(
      (next: HTMLElement | null) => {
        node.current?.removeEventListener(COMPLETE_EVENT, listener.current);
        node.current = next;
        next?.addEventListener(COMPLETE_EVENT, listener.current);
        if (typeof ref === "function") ref(next);
        else if (ref) (ref as { current: HTMLElement | null }).current = next;
      },
      [ref],
    );

    const values = props as Record<string, Serializable>;
    const elementProps: Record<string, unknown> = { ref: setRef as Ref<HTMLElement> };
    if (props.className) elementProps.class = props.className;
    if (props.style) elementProps.style = props.style;
    if (props.id) elementProps.id = props.id;
    for (const [prop, attribute] of Object.entries(attributes)) {
      const value = serialize(prop, values[prop]);
      if (value !== undefined) elementProps[attribute] = value;
    }
    if (remountOn.length) {
      elementProps.key = remountOn.map((p) => String(values[p] ?? "")).join("|");
    }
    return createElement(tag, elementProps, props.children);
  });
  Widget.displayName = tag
    .replace(/^ts-/, "")
    .split("-")
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join("");
  return Widget as unknown as ForwardRefExoticComponent<Props & RefAttributes<HTMLElement>>;
}
