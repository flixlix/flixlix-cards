// PROTOTYPE: throwaway code, do not merge. A circle's remaining options, as closed sections.
import { changed, Disclosure, type EditorProps, Fields } from "./controls";
import { type Group, GROUP_TITLES, nodeFields, type Target } from "./model";

const ORDER: Group[] = ["sensor", "charge", "look", "colors", "zero", "info", "outage", "tap"];

/** Options already answered by the plain-language questions above the sections. */
const ASKED = new Set(["name", "icon", "invert_state", "display_zero", "display_zero_state"]);

export function NodeSections({
  target,
  groups = ORDER,
  open = false,
  ...props
}: EditorProps & { target: Target; groups?: Group[]; open?: boolean }) {
  const fields = nodeFields(target.info).filter(
    (field) =>
      !ASKED.has(field.id) ||
      // The low-carbon node's invert has no direction check to replace it.
      (field.id === "invert_state" && !target.info.twoWay)
  );
  return (
    <>
      {ORDER.filter((group) => groups.includes(group)).map((group) => {
        const own = fields.filter((field) => field.group === group);
        if (own.length === 0) {
          return null;
        }
        const count = changed(props.config, target.path, own);
        const form = <Fields {...props} fields={own} base={target.path} info={target.info} />;
        return open ? (
          <section className="pe-open-section" key={group}>
            <h5>{GROUP_TITLES[group]}</h5>
            {form}
          </section>
        ) : (
          <Disclosure
            key={group}
            title={group === "sensor" ? "More about this sensor" : GROUP_TITLES[group]}
            aside={count > 0 ? `${count} set` : undefined}
          >
            {form}
          </Disclosure>
        );
      })}
    </>
  );
}
