"use client";

import { useEffect } from "react";

import { startCounting } from "@/lib/counts";

/** Counts visits, tours and resume taps, and nothing about who it is. It shows nothing. */
export function Counter() {
  useEffect(startCounting, []);
  return null;
}
