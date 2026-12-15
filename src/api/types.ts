export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

export type Paginated<T> = {
  meta: PaginationMeta;
  data: T[];
};

export type ApiRole = "user" | "manager";
export type ApiReactionType = "positive" | "negative";
export type ApiRequestStatus = "pending" | "approved" | "rejected";

export type ApiCategory = {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
};

export type ApiMap = {
  id: string;
  name: string;
  lat_min: number;
  lat_max: number;
  lon_min: number;
  lon_max: number;
};

export type ApiLocation = {
  id: string;
  mapId: string;
  categoryId: string;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  its_official: boolean;
  address: string;
  hours: string;
  visits: number;
  art: string;
  created_at: string;
};

export type ApiEvent = {
  id: string;
  mapId: string;
  categoryId: string;
  organizerId: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  its_official: boolean;
  outstanding: boolean;
  latitude: number;
  longitude: number;
  organizer: string;
  place: string;
  faculty: string;
  career: string;
  positive: number;
  negative: number;
  visits: number;
  art: string;
  created_at: string;
};

export type ApiUser = {
  id: string;
  name: string;
  email: string;
  lapel: string;
  role: ApiRole;
  is_resident: boolean;
  suspended: boolean;
  reason_suspension: string | null;
  faculty: string;
  created_at: string;
};

/** Usuario autenticado devuelto por /auth/login, /auth/register y /auth/me. */
export type ApiAuthUser = Pick<
  ApiUser,
  "id" | "name" | "email" | "lapel" | "role" | "is_resident" | "faculty"
> & {
  sessionId?: string;
};

/** Datos mínimos del directorio público para mostrar autores. */
export type ApiDirectoryUser = Pick<
  ApiUser,
  "id" | "name" | "role" | "faculty"
>;

export type ApiLoginResponse = {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: ApiAuthUser;
};

export type RegisterPayload = {
  name: string;
  email: string;
  lapel: string;
  password: string;
};

export type ApiComment = {
  id: string;
  eventId: string;
  userId: string;
  text: string;
  created_at: string;
  edited_at: string;
};

export type ApiReaction = {
  id: string;
  eventId: string;
  userId: string;
  type: ApiReactionType;
  created_at: string;
};

export type ApiComplaint = {
  id: string;
  eventId: string;
  userId: string;
  reason: string;
  ignored: boolean;
  created_at: string;
};

export type ApiLocationRequest = {
  id: string;
  applicantId: string;
  categoryId: string;
  mapId: string;
  managerId: string | null;
  locationId: string | null;
  name: string;
  description: string | null;
  reason: string;
  status: ApiRequestStatus;
  response: string | null;
  latitude: number;
  longitude: number;
  created_at: string;
  done_at: string | null;
};

export type CreateEventPayload = {
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  mapId: string;
  categoryId: string;
  organizer?: string;
  place?: string;
  latitude?: number;
  longitude?: number;
  faculty?: string;
  career?: string;
  art?: string;
  its_official?: boolean;
  outstanding?: boolean;
};

export type UpdateEventPayload = Partial<CreateEventPayload>;

export type CreateLocationPayload = {
  mapId: string;
  categoryId: string;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  its_official: boolean;
  address?: string;
  hours?: string;
  visits?: number;
  art?: string;
};

export type UpdateLocationPayload = Partial<CreateLocationPayload>;

export type CreateCategoryPayload = {
  name: string;
  description: string;
  icon?: string;
  color?: string;
};

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

export type CreateLocationRequestPayload = {
  categoryId: string;
  mapId: string;
  name: string;
  description?: string;
  reason: string;
  latitude: number;
  longitude: number;
};

export type UpdateUserPayload = {
  role?: ApiRole;
  suspended?: boolean;
  reason_suspension?: string | null;
};
