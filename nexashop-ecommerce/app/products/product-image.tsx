import Image from "next/image";
import { Shirt } from "lucide-react";
import { imageURL } from "../../lib/catalogue";

export function ProductPhoto({ id, name }: { id?: string; name: string }) {
  return (
    <div className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-2xl bg-[#313d29]">
      {id ? (
        <Image src={imageURL(id)} alt={name} fill unoptimized className="object-contain" />
      ) : (
        <Shirt aria-hidden="true" size={64} strokeWidth={1} className="text-[#e1ed9d]" />
      )}
    </div>
  );
}
