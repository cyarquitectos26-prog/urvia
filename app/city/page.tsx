"use client";
import dynamic from "next/dynamic";
import { CityLoading } from "@/components/city3d/CityPanels";
import "./city.css";

const CityExperience = dynamic(() => import("@/components/city3d/CityExperience"), {
  ssr: false,
  loading: () => <div className="city-experience"><CityLoading /></div>,
});
export default function CityPage() { return <CityExperience />; }
