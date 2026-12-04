import { connection } from "next/server";
import { getAvailabilitySettings } from "@/lib/availability";
import { todayInZone, type AvailabilityException, type AvailabilityRule } from "@/lib/schedule";

const days = [
  { value: 1, label: "Lundi" },
  { value: 2, label: "Mardi" },
  { value: 3, label: "Mercredi" },
  { value: 4, label: "Jeudi" },
  { value: 5, label: "Vendredi" },
  { value: 6, label: "Samedi" },
  { value: 0, label: "Dimanche" },
];

// « 08:30 » devient « 8 h 30 », « 14:00 » devient « 14 h ».
function time(value: string) {
  const [hours, minutes] = value.split(":");
  return `${Number(hours)} h${minutes === "00" ? "" : ` ${minutes}`}`;
}

const dayMonth = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long" });
const shortDate = (date: string) => dayMonth.format(new Date(`${date}T12:00:00Z`));

// Horaires de consultation lus dans la base : ce que l’équipe règle dans l’espace cabinet s’affiche ici.
export default async function OpeningHours() {
  await connection();
  let rules: AvailabilityRule[];
  let exceptions: AvailabilityException[];
  try {
    ({ rules, exceptions } = await getAvailabilitySettings());
  } catch {
    return <p className="hours-fallback">Les horaires sont momentanément indisponibles. Appelez le cabinet pour les connaître.</p>;
  }

  const today = todayInZone(Date.now());
  const closures = exceptions.filter((closure) => closure.endsOn >= today).slice(0, 3);

  return (
    <>
      <dl className="hours-list">
        {days.map((day) => {
          const ranges = rules.filter((rule) => rule.weekday === day.value);
          return (
            <div key={day.value} className={ranges.length ? "" : "is-closed"}>
              <dt>{day.label}</dt>
              <dd>{ranges.length ? ranges.map((range) => `${time(range.startTime)} – ${time(range.endTime)}`).join(", ") : "Fermé"}</dd>
            </div>
          );
        })}
      </dl>
      {closures.length > 0 && (
        <ul className="hours-closures">
          {closures.map((closure) => (
            <li key={closure.startsOn}>
              Fermé {closure.startsOn === closure.endsOn ? `le ${shortDate(closure.startsOn)}` : `du ${shortDate(closure.startsOn)} au ${shortDate(closure.endsOn)}`}
              {closure.label ? ` : ${closure.label}` : ""}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
