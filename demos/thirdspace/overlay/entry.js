import React from "react";
import { ctx } from "expo-router/_ctx";
import { ExpoRoot } from "expo-router/build/ExpoRoot";
import { Head } from "expo-router/build/head";

import { supabase } from "../src/api/supabase";

// A made-up account that has already given a birthday and a name, so one tap on the welcome screen
// leads to the map. Signing out clears it, and the next sign-in asks every question.
void Promise.all([
  supabase.rpc("confirm_age", { p_birth_date: "1995-05-15" }),
  supabase.from("profiles").update({ display_name: "Alex" }),
]);

export function App() {
  return (
    <Head.Provider>
      <ExpoRoot context={ctx} location="/" />
    </Head.Provider>
  );
}
