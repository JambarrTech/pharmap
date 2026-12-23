import { PinSvg } from "./icons";

type Props = {
  selected?: boolean;
  face?: string;
  edge?: string;
  className?: string;
};

export default function Pin({ selected = false, face = "#11A86F", edge = "#0A6B49", className = "" }: Props) {
  return (
    <span className={"ui-pin" + (selected ? " sel" : "") + (className ? " " + className : "")} aria-hidden="true">
      <PinSvg selected={selected} face={face} edge={edge} />
    </span>
  );
}
