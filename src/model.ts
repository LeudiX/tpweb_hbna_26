export type Role = "usuario" | "gestor";
export type Coords = [number, number];
export type Category = {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
};
export type Place = {
  id: string;
  name: string;
  description: string;
  category: string;
  coords: Coords;
  official: boolean;
  address: string;
  hours: string;
  visits: number;
  art: string;
};
export type Event = {
  id: string;
  name: string;
  description: string;
  category: string;
  coords: Coords;
  organizer: string;
  author: string;
  start: string;
  end: string;
  faculty: string;
  career: string;
  featured: boolean;
  positive: number;
  negative: number;
  visits: number;
  place: string;
  art: string;
  votes: Record<string, "positive" | "negative">;
};
export type User = {
  id: string;
  name: string;
  email: string;
  badge: string;
  role: Role;
  blocked: boolean;
  faculty: string;
  suspensionReason?: string;
};
export type Comment = {
  id: string;
  event: string;
  author: string;
  text: string;
  date: string;
};
export type Report = {
  id: string;
  event: string;
  author: string;
  reason: string;
  ignored: boolean;
};
export type Request = {
  id: string;
  name: string;
  category: string;
  description: string;
  coords: Coords;
  reason: string;
  author: string;
  status: "pending" | "approved" | "rejected";
  response: string;
  date: string;
};
export type Data = {
  categories: Category[];
  places: Place[];
  events: Event[];
  users: User[];
  comments: Comment[];
  reports: Report[];
  requests: Request[];
};
export const CAMPUS: Coords = [22.988, -82.4655];
export const MY_POSITION: Coords = [22.9858, -82.4668];
export const CAMPUS_BOUNDS: [Coords, Coords] = [
  [22.977, -82.478],
  [22.998, -82.454],
];
export const faculties = [
  "Tecnologías Interactivas",
  "Tecnologías Educativas",
  "Tecnologías Libres",
  "Inteligencia Organizacional",
  "CITEC",
  "Ciberseguridad",
];
export const careers = [
  "Ingeniería en Ciencias Informáticas",
  "Ingeniería en Ciberseguridad",
  "Ingeniería en Bioinformática",
  "Administración de Redes y Seguridad Informática",
];
export const uid = () => crypto.randomUUID();
export const inCampus = ([lat, lng]: Coords) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat >= CAMPUS_BOUNDS[0][0] &&
  lat <= CAMPUS_BOUNDS[1][0] &&
  lng >= CAMPUS_BOUNDS[0][1] &&
  lng <= CAMPUS_BOUNDS[1][1];
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const dateLabel = (s: string) =>
  new Intl.DateTimeFormat("es", { day: "numeric", month: "short" }).format(
    new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T12:00:00` : s),
  );
export const toDateTimeLocal = (value: string) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
export const timeLabel = (s: string) =>
  new Intl.DateTimeFormat("es", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(s));
