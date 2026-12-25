import { redirect } from "next/navigation";

// "/" hat noch keinen eigenen Inhalt
export default function Home() {
	redirect("/groups");
}
