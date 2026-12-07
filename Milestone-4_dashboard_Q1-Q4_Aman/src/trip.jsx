import { createContext, useContext, useState } from "react";

// The airport the reader says they are flying into. It follows them through every chapter.
const Ctx = createContext({ airport: "ATL", setAirport: () => {} });
export function TripProvider({ children }) {
  const [airport, setAirport] = useState("ATL");
  return <Ctx.Provider value={{ airport, setAirport }}>{children}</Ctx.Provider>;
}
export const useTrip = () => useContext(Ctx);
