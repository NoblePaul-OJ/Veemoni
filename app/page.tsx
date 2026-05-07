import { getAppState } from "@/lib/data";
import { VeemoniApp } from "@/components/VeemoniApp";

export default async function Page() {
  const state = await getAppState();
  return <VeemoniApp initialState={state} />;
}
