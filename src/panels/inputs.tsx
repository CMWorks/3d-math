import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

interface MathInputProps<T> {
    label: ReactNode;
    /** The text of the value in use */
    text: string;
    /** Turns the text into a value, or throws an error that explains what is wrong. */
    parse: (text: string) => T;
    onChange: (value: T) => void;
    hint?: string;
    /** What is wrong with the value in use, shown in place of the hint */
    problem?: string | false;
    /** Raise this to remove unfinished text and its error from the box. */
    resets?: number;
}

/**
 * A text box for a formula. It applies the text when the user stops typing for a moment, if the text is valid.
 * An error only shows after Enter or after leaving the box, because half a formula is rarely valid.
 */
export function MathInput<T>({ label, text, parse, onChange, hint, problem, resets }: MathInputProps<T>) {
    const id = useId();
    // What the user typed, until it is applied
    const [draft, setDraft] = useState<string>();
    const [error, setError] = useState("");

    useEffect(() => {
        if (draft === undefined) return;
        const timer = setTimeout(apply, 250);
        return () => clearTimeout(timer);
    }); // Runs after every render, because apply must not use old options.

    // A normal effect could run too late, after leaving the box has used the text again.
    useLayoutEffect(() => {
        setDraft(undefined);
        setError("");
    }, [resets]);

    /** Uses the typed text if it is valid. Returns what is wrong with it, or "" if nothing is. */
    function apply(): string {
        if (draft === undefined) return "";
        try {
            if (draft !== text) onChange(parse(draft));
            setDraft(undefined);
            setError("");
            return "";
        } catch (error) {
            return (error as Error).message;
        }
    }

    const message = error || problem;

    return (
        <div className="field text-field">
            <label htmlFor={id}>{label}</label>
            <input
                id={id}
                type="text"
                value={draft ?? text}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                aria-invalid={error !== ""}
                aria-describedby={`${id}-note`}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={() => setError(apply())}
                onKeyDown={(event) => event.key === "Enter" && setError(apply())}
            />
            <p id={`${id}-note`} className={message ? "error" : "hint"} role={message ? "alert" : undefined}>
                {message || hint}
            </p>
        </div>
    );
}

interface SliderProps {
    label: string;
    min: number;
    max: number;
    value: number;
    onChange: (value: number) => void;
}

/** A slider with a number box. It applies the number when the user lets go, because drawing can take a moment. */
export function Slider({ label, min, max, value, onChange }: SliderProps) {
    const id = useId();
    const container = useRef<HTMLDivElement>(null);
    const [shown, setShown] = useState(String(value));

    // React's onChange runs on every movement. The browser's own change event only runs at the end.
    useEffect(() => {
        const element = container.current!;
        function handleEnd(event: Event) {
            const typed = (event.target as HTMLInputElement).valueAsNumber;
            const next = Number.isNaN(typed) ? value : Math.min(max, Math.max(min, Math.round(typed)));
            setShown(String(next));
            onChange(next);
        }
        element.addEventListener("change", handleEnd);
        return () => element.removeEventListener("change", handleEnd);
    }, [min, max, value, onChange]);

    const inputProps = {
        min,
        max,
        value: shown,
        onChange: (event: { target: HTMLInputElement }) => setShown(event.target.value),
    };
    return (
        <div className="field">
            <label htmlFor={id}>{label}</label>
            <div className="slider" ref={container}>
                <input id={id} type="range" {...inputProps} />
                <input type="number" inputMode="numeric" aria-label={label} {...inputProps} />
            </div>
        </div>
    );
}

interface CheckboxProps {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}

export function Checkbox({ label, checked, onChange }: CheckboxProps) {
    return (
        <label className="option">
            <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
            {label}
        </label>
    );
}

interface ChoiceProps<T extends string> {
    label: string;
    /** The text to show for each value */
    options: Record<T, string>;
    value: T;
    onChange: (value: T) => void;
}

/** A row of options of which one is picked. */
export function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
    const name = useId();
    return (
        <fieldset className="field">
            <legend>{label}</legend>
            <div className="options">
                {(Object.keys(options) as T[]).map((option) => (
                    <label key={option} className="option">
                        <input type="radio" name={name} checked={option === value} onChange={() => onChange(option)} />
                        {options[option]}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
