import { preload } from "react-dom";
import Greeting from "@/components/Greeting";

export default function Page() {
  preload("/market.webp", { as: "image" });
  preload("/subjects.webp", { as: "image" });
  return <Greeting />;
}
