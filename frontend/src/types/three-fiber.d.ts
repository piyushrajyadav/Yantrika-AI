declare module "@react-three/fiber" {
  import type { FC, ReactNode } from "react";

  export interface CanvasProps {
    children?: ReactNode;
    dpr?: number | [number, number];
    gl?: Record<string, unknown>;
    camera?: Record<string, unknown>;
    frameloop?: "always" | "demand" | "never";
    className?: string;
    style?: React.CSSProperties;
    [key: string]: unknown;
  }

  export const Canvas: FC<CanvasProps>;

  export function useFrame(
    callback: (state: { clock: { elapsedTime: number } }, delta: number) => void,
    renderPriority?: number
  ): void;

  export function useThree(): Record<string, unknown>;
  export function useLoader(loader: unknown, url: string): unknown;
  export function useGraph(object: unknown): unknown;
}

declare module "@react-three/drei" {
  import type { FC, ReactNode } from "react";

  export interface PerspectiveCameraProps {
    makeDefault?: boolean;
    position?: [number, number, number];
    fov?: number;
    near?: number;
    far?: number;
    children?: ReactNode;
    [key: string]: unknown;
  }

  export const PerspectiveCamera: FC<PerspectiveCameraProps>;
  export const OrbitControls: FC<Record<string, unknown>>;
  export const Environment: FC<Record<string, unknown>>;
}

declare module "three/src/math/MathUtils.js" {
  export function degToRad(degrees: number): number;
  export function radToDeg(radians: number): number;
}

/* R3F extends JSX.IntrinsicElements with Three.js element types */
declare namespace JSX {
  // eslint-disable-next-line @typescript-eslint/no-empty-interface
  interface IntrinsicElements {
    // biome-ignore: R3F needs permissive types for three.js scene objects
    mesh: any;
    group: any;
    ambientLight: any;
    directionalLight: any;
    pointLight: any;
    color: any;
    primitive: any;
  }
}
