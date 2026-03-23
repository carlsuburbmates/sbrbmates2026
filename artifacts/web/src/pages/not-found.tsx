import { Link } from "react-router-dom";
import { Button } from "@/components/ui-elements";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <h1 className="text-9xl font-display font-black text-primary mb-4">404</h1>
      <h2 className="text-3xl font-bold uppercase tracking-widest mb-6">PAGE NOT FOUND</h2>
      <p className="text-muted-foreground mb-8 max-w-md">
        The creator or page you're looking for has vanished into the underground.
      </p>
      <Link to="/">
        <Button>RETURN HOME</Button>
      </Link>
    </div>
  );
}
