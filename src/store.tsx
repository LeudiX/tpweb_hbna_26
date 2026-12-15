import { tw } from "./styles";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import {
  ApiError,
  api,
  clearAuthToken,
  getAll,
  getAuthToken,
  setAuthToken,
} from "./api/client";
import {
  emptyData,
  mapAuthUser,
  mapCategory,
  mapComment,
  mapComplaint,
  mapDirectoryUser,
  mapEvent,
  mapLocation,
  mapRequest,
  mapUser,
  votesByEvent,
} from "./api/mappers";
import type {
  ApiAuthUser,
  ApiCategory,
  ApiComment,
  ApiComplaint,
  ApiDirectoryUser,
  ApiEvent,
  ApiLocation,
  ApiLocationRequest,
  ApiLoginResponse,
  ApiMap,
  ApiReaction,
  ApiReactionType,
  ApiUser,
  CreateCategoryPayload,
  CreateEventPayload,
  CreateLocationPayload,
  CreateLocationRequestPayload,
  RegisterPayload,
  UpdateCategoryPayload,
  UpdateEventPayload,
  UpdateLocationPayload,
  UpdateUserPayload,
} from "./api/types";
import type { Data, User } from "./model";

function messageFromError(error: unknown) {
  return error instanceof Error
    ? error.message
    : "No se pudo completar la operación.";
}

export type EventDraft = {
  name: string;
  description: string;
  categoryId: string;
  organizer: string;
  latitude: number;
  longitude: number;
  place: string;
  start_date: string;
  end_date: string;
  faculty: string;
  career: string;
};

export type RequestDraft = {
  name: string;
  categoryId: string;
  description: string;
  reason: string;
  latitude: number;
  longitude: number;
};

export type LocationDraft = {
  name: string;
  categoryId: string;
  description: string;
  latitude: number;
  longitude: number;
  its_official: boolean;
  address: string;
  hours?: string;
  visits?: number;
  art?: string;
};

type Store = {
  data: Data;
  user: User | undefined;
  loading: boolean;
  error: string | null;
  mapId: string | undefined;
  login: (identifier: string, password: string) => Promise<User>;
  signUp: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  toast: (message: string, kind?: "success" | "error") => void;
  reload: () => Promise<boolean>;
  createEvent: (draft: EventDraft) => Promise<boolean>;
  updateEvent: (
    id: string,
    draft: Partial<EventDraft> & { outstanding?: boolean },
  ) => Promise<boolean>;
  setEventFeatured: (id: string, featured: boolean) => Promise<boolean>;
  deleteEvent: (id: string) => Promise<boolean>;
  vote: (eventId: string, type: ApiReactionType) => Promise<boolean>;
  addComment: (eventId: string, text: string) => Promise<boolean>;
  editComment: (id: string, text: string) => Promise<boolean>;
  deleteComment: (id: string) => Promise<boolean>;
  reportEvent: (eventId: string, reason: string) => Promise<boolean>;
  ignoreReport: (id: string) => Promise<boolean>;
  createRequest: (draft: RequestDraft) => Promise<boolean>;
  approveRequest: (id: string, official: boolean) => Promise<boolean>;
  rejectRequest: (id: string, reason: string) => Promise<boolean>;
  createCategory: (
    draft: Pick<CreateCategoryPayload, "name" | "description">,
  ) => Promise<boolean>;
  updateCategory: (id: string, draft: UpdateCategoryPayload) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
  createLocation: (draft: LocationDraft) => Promise<boolean>;
  updateLocation: (id: string, draft: UpdateLocationPayload) => Promise<boolean>;
  deleteLocations: (ids: string[]) => Promise<boolean>;
  updateUser: (id: string, changes: UpdateUserPayload) => Promise<boolean>;
};

const Context = createContext<Store | null>(null);

export function Provider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(emptyData);
  const [mapId, setMapId] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User>();
  const [message, setMessage] = useState("");
  const [toastKind, setToastKind] = useState<"success" | "error">("success");
  const toastRef = useRef<HTMLDivElement>(null);
  const reactionsRef = useRef<ApiReaction[]>([]);
  const authRef = useRef<User | null>(null);

  const toast = useCallback(
    (m: string, kind: "success" | "error" = "success") => {
      setToastKind(kind);
      setMessage(m);
    },
    [],
  );

  const applyAuth = useCallback((next: User | null) => {
    authRef.current = next;
    setUser(next ?? undefined);
  }, []);

  const loadAll = useCallback(async (initial: boolean) => {
    if (initial) setLoading(true);
    setError(null);

    const auth = authRef.current;
    const isManager = auth?.role === "gestor";

    try {
      const [
        categories,
        maps,
        locations,
        events,
        users,
        comments,
        reactions,
        requests,
        complaints,
      ] = await Promise.all([
        getAll<ApiCategory>("/categories"),
        getAll<ApiMap>("/maps"),
        getAll<ApiLocation>("/locations"),
        getAll<ApiEvent>("/events"),
        isManager
          ? getAll<ApiUser>("/users").then((items) => items.map(mapUser))
          : api
              .get<ApiDirectoryUser[]>("/users/directory")
              .then((items) => items.map(mapDirectoryUser)),
        getAll<ApiComment>("/comments"),
        getAll<ApiReaction>("/reactions"),
        auth
          ? getAll<ApiLocationRequest>("/locations-request")
          : Promise.resolve<ApiLocationRequest[]>([]),
        isManager
          ? getAll<ApiComplaint>("/complaints")
          : Promise.resolve<ApiComplaint[]>([]),
      ]);

      reactionsRef.current = reactions;
      const votes = votesByEvent(reactions);

      setData({
        categories: categories.map(mapCategory),
        places: locations.map(mapLocation),
        events: events.map((event) => mapEvent(event, votes.get(event.id))),
        users,
        comments: comments.map(mapComment),
        reports: complaints.map(mapComplaint),
        requests: requests.map(mapRequest),
      });
      setMapId(maps[0]?.id);

      setLoading(false);
      return true;
    } catch (loadError) {
      if (loadError instanceof ApiError && loadError.status === 401) {
        clearAuthToken();
        applyAuth(null);
      }
      setError(messageFromError(loadError));
      setLoading(false);
      return false;
    }
  }, [applyAuth]);

  useEffect(() => {
    let active = true;

    async function boot() {
      if (getAuthToken()) {
        try {
          const me = await api.get<ApiAuthUser>("/auth/me");
          if (active) applyAuth(mapAuthUser(me));
        } catch {
          clearAuthToken();
          if (active) applyAuth(null);
        }
      }

      if (active) await loadAll(true);
    }

    void boot();

    return () => {
      active = false;
    };
  }, [applyAuth, loadAll]);

  useEffect(() => {
    if (!message) return;
    toastRef.current?.showPopover?.();
    const timer = setTimeout(() => setMessage(""), 4500);
    return () => clearTimeout(timer);
  }, [message]);

  const activeUser = user;

  async function login(identifier: string, password: string) {
    const response = await api.post<ApiLoginResponse>("/auth/login", {
      identifier,
      password,
    });
    setAuthToken(response.accessToken);
    const mapped = mapAuthUser(response.user);
    applyAuth(mapped);
    await loadAll(false);
    return mapped;
  }

  async function signUp(payload: RegisterPayload) {
    const response = await api.post<ApiLoginResponse>("/auth/register", payload);
    setAuthToken(response.accessToken);
    const mapped = mapAuthUser(response.user);
    applyAuth(mapped);
    await loadAll(false);
    return mapped;
  }

  async function logout() {
    try {
      await api.post("/auth/logout", {});
    } catch {
      /* La sesión puede haber caducado ya: se limpia igualmente. */
    }

    clearAuthToken();
    applyAuth(null);
    await loadAll(false);
  }

  async function run(operation: () => Promise<unknown>) {
    try {
      await operation();
    } catch (actionError) {
      if (actionError instanceof ApiError && actionError.status === 401) {
        clearAuthToken();
        applyAuth(null);
        toast("Tu sesión ha expirado. Inicia sesión de nuevo.", "error");
        await loadAll(false);
        return false;
      }
      toast(messageFromError(actionError), "error");
      return false;
    }

    const refreshed = await loadAll(false);
    if (!refreshed) {
      toast(
        "El cambio se guardó, pero no se pudieron recargar los datos.",
        "error",
      );
    }
    return refreshed;
  }

  async function reload() {
    return loadAll(true);
  }

  async function createEvent(draft: EventDraft) {
    if (!activeUser) {
      toast("Debes iniciar sesión para crear un evento.", "error");
      return false;
    }
    if (!mapId) {
      toast("No hay un mapa configurado en el servidor.", "error");
      return false;
    }
    const payload: CreateEventPayload = {
      ...draft,
      mapId,
    };
    return run(() => api.post("/events", payload));
  }

  async function updateEvent(
    id: string,
    draft: Partial<EventDraft> & { outstanding?: boolean },
  ) {
    const payload: UpdateEventPayload = { ...draft };
    return run(() => api.patch(`/events/${id}`, payload));
  }

  async function setEventFeatured(id: string, featured: boolean) {
    return run(() => api.patch(`/events/${id}`, { outstanding: featured }));
  }

  async function deleteEvent(id: string) {
    return run(() => api.delete(`/events/${id}`));
  }

  async function vote(eventId: string, type: ApiReactionType) {
    if (!activeUser) {
      toast("Debes iniciar sesión para validar un evento.", "error");
      return false;
    }
    const current = reactionsRef.current.find(
      (reaction) =>
        reaction.eventId === eventId && reaction.userId === activeUser.id,
    );

    if (!current) {
      return run(() =>
        api.post("/reactions", {
          eventId,
          type,
        }),
      );
    }

    if (current.type === type) {
      return run(() => api.delete(`/reactions/${current.id}`));
    }

    return run(() =>
      api.patch(`/reactions/${current.id}`, {
        type,
      }),
    );
  }

  async function addComment(eventId: string, text: string) {
    if (!activeUser) {
      toast("Debes iniciar sesión para comentar.", "error");
      return false;
    }
    return run(() => api.post("/comments", { eventId, text }));
  }

  async function editComment(id: string, text: string) {
    return run(() => api.patch(`/comments/${id}`, { text }));
  }

  async function deleteComment(id: string) {
    return run(() => api.delete(`/comments/${id}`));
  }

  async function reportEvent(eventId: string, reason: string) {
    if (!activeUser) {
      toast("Debes iniciar sesión para denunciar un evento.", "error");
      return false;
    }
    return run(() =>
      api.post("/complaints", {
        eventId,
        reason,
      }),
    );
  }

  async function ignoreReport(id: string) {
    return run(() => api.patch(`/complaints/${id}`, { ignored: true }));
  }

  async function createRequest(draft: RequestDraft) {
    if (!activeUser) {
      toast("Debes iniciar sesión para enviar una solicitud.", "error");
      return false;
    }
    if (!mapId) {
      toast("No hay un mapa configurado en el servidor.", "error");
      return false;
    }
    const payload: CreateLocationRequestPayload = {
      ...draft,
      mapId,
    };
    return run(() => api.post("/locations-request", payload));
  }

  async function approveRequest(id: string, official: boolean) {
    return run(() =>
      api.post(`/locations-request/${id}/approve`, {
        official,
      }),
    );
  }

  async function rejectRequest(id: string, reason: string) {
    return run(() =>
      api.post(`/locations-request/${id}/reject`, {
        reason,
      }),
    );
  }

  async function createCategory(
    draft: Pick<CreateCategoryPayload, "name" | "description">,
  ) {
    const payload: CreateCategoryPayload = {
      ...draft,
      icon: "pin",
      color: "#6b7280",
    };
    return run(() => api.post("/categories", payload));
  }

  async function updateCategory(id: string, draft: UpdateCategoryPayload) {
    return run(() => api.patch(`/categories/${id}`, draft));
  }

  async function deleteCategory(id: string) {
    return run(() => api.delete(`/categories/${id}`));
  }

  async function createLocation(draft: LocationDraft) {
    if (!mapId) {
      toast("No hay un mapa configurado en el servidor.", "error");
      return false;
    }
    const payload: CreateLocationPayload = {
      ...draft,
      mapId,
      hours: draft.hours ?? "Consulta los horarios en el lugar",
      visits: draft.visits ?? 0,
      art: draft.art ?? "faculty",
    };
    return run(() => api.post("/locations", payload));
  }

  async function updateLocation(id: string, draft: UpdateLocationPayload) {
    return run(() => api.patch(`/locations/${id}`, draft));
  }

  async function deleteLocations(ids: string[]) {
    return run(() =>
      Promise.all(ids.map((id) => api.delete(`/locations/${id}`))),
    );
  }

  async function updateUser(id: string, changes: UpdateUserPayload) {
    return run(() => api.patch(`/users/${id}`, changes));
  }

  return (
    <Context.Provider
      value={{
        data,
        user,
        loading,
        error,
        mapId,
        login,
        signUp,
        logout,
        toast,
        reload,
        createEvent,
        updateEvent,
        setEventFeatured,
        deleteEvent,
        vote,
        addComment,
        editComment,
        deleteComment,
        reportEvent,
        ignoreReport,
        createRequest,
        approveRequest,
        rejectRequest,
        createCategory,
        updateCategory,
        deleteCategory,
        createLocation,
        updateLocation,
        deleteLocations,
        updateUser,
      }}
    >
      {children}
      {message ? (
        <div
          className={tw("toast")}
          popover="manual"
          ref={toastRef}
          role="status"
        >
          <span
            className={tw(
              `toast-check ${toastKind === "error" ? "toast-warning" : ""}`,
            )}
          >
            {toastKind === "error" ? "!" : "✓"}
          </span>
          <span>{message}</span>
          <button aria-label="Cerrar aviso" onClick={() => setMessage("")}>
            ✕
          </button>
        </div>
      ) : null}
    </Context.Provider>
  );
}

export function useStore() {
  const context = useContext(Context);
  if (!context) throw new Error("Missing GeoUCI provider");
  return context;
}
