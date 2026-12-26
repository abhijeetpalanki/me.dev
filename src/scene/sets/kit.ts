import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  type BufferGeometry,
  type Group,
  type Material,
  type MeshStandardMaterialParameters,
  type Texture,
} from "three";
import { DISPLAY_FONT } from "../screens/program";
import { panel } from "../shapes";

/** Remembers what a set created, so leaving the page frees all of it. */
export class Kit {
  private readonly owned: (BufferGeometry | Material | Texture)[] = [];

  own<T extends BufferGeometry | Material | Texture>(item: T): T {
    this.owned.push(item);
    return item;
  }

  material(options: MeshStandardMaterialParameters): MeshStandardMaterial {
    return this.own(new MeshStandardMaterial(options));
  }

  add(parent: Group, geometry: BufferGeometry, material: Material, shadow = true): Mesh {
    const mesh = new Mesh(this.own(geometry), material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /** Words printed on a surface. `width` and `height` are scene units, `size` is the letter height in them. */
  label(
    lines: readonly {
      text: string;
      align: "left" | "center" | "right";
      size: number;
      weight?: number;
    }[],
    width: number,
    height: number,
    color: string,
    density: number,
  ): Mesh<BufferGeometry, MeshBasicMaterial> {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * density);
    canvas.height = Math.ceil(height * density);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = color;
      ctx.textBaseline = "middle";
      for (const { text, align, size, weight = 600 } of lines) {
        ctx.font = `${weight} ${size * density}px ${DISPLAY_FONT}`;
        ctx.textAlign = align;
        const x = align === "left" ? 0 : align === "right" ? canvas.width : canvas.width / 2;
        ctx.fillText(text, x, canvas.height / 2, canvas.width);
      }
    }
    const map = this.own(new CanvasTexture(canvas));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    const material = this.own(
      new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
    );
    const mesh = new Mesh<BufferGeometry, MeshBasicMaterial>(
      this.own(panel(width, height, 0.001)),
      material,
    );
    mesh.renderOrder = 2;
    return mesh;
  }

  dispose(): void {
    this.owned.forEach((item) => item.dispose());
  }
}
