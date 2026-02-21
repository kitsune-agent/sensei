/** Button component props */
export interface ButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

/** Creates a button element */
export function createButton(props: ButtonProps): string {
  return `<button>${props.label}</button>`;
}
