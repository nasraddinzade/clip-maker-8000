import React, { useState } from "react";
import { Composition, continueRender, delayRender } from "remotion";
import { FPS, H, W } from "./theme/brand";
import { fontsReady } from "./theme/fonts";
import { Opening, OpeningProps, ProductStill } from "./film/Opening";
import { DURATION_S, Film, FilmProps } from "./film/Film";
import { Cover, CoverProps } from "./film/Cover";
import { Avatar } from "./film/Avatar";

const FontGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [h] = useState(() => delayRender("fonts"));
  React.useEffect(() => { fontsReady.then(() => continueRender(h)); }, [h]);
  return <>{children}</>;
};
const OpeningG: React.FC<OpeningProps> = (p) => <FontGate><Opening {...p} /></FontGate>;
const FilmG: React.FC<FilmProps> = (p) => <FontGate><Film {...p} /></FontGate>;
const CoverG: React.FC<CoverProps> = (p) => <FontGate><Cover {...p} /></FontGate>;
const AvatarG: React.FC<{ palette?: string }> = (p) => <FontGate><Avatar {...p} /></FontGate>;
const ProductG: React.FC<{ palette?: string; layout?: "low" | "high"; aspect?: number }> = (p) => <FontGate><ProductStill {...p} /></FontGate>;

export const Root: React.FC = () => (
  <>
    <Composition id="Avatar" component={AvatarG} durationInFrames={1} fps={FPS} width={1080} height={1080} defaultProps={{}} />
    <Composition id="Cover1x1" component={CoverG} durationInFrames={1} fps={FPS} width={1080} height={1080} defaultProps={{ kind: "1x1" } as CoverProps} />
    <Composition id="Cover3x4" component={CoverG} durationInFrames={1} fps={FPS} width={1080} height={1440} defaultProps={{ kind: "3x4" } as CoverProps} />
    <Composition id="Cover9x16" component={CoverG} durationInFrames={1} fps={FPS} width={1080} height={1920} defaultProps={{ kind: "9x16" } as CoverProps} />
    <Composition id="Film" component={FilmG} durationInFrames={Math.round(DURATION_S * FPS)} fps={FPS} width={W} height={H} defaultProps={{ palette: "v2" } as FilmProps} />
    <Composition id="Opening" component={OpeningG} durationInFrames={Math.round(2.0 * FPS)} fps={FPS} width={W} height={H} defaultProps={{ palette: "v2", variant: "A", layout: "low" } as OpeningProps} />
    <Composition id="Product" component={ProductG} durationInFrames={1} fps={FPS} width={W} height={H} defaultProps={{ palette: "v2", layout: "low" } as { palette?: string; layout?: "low" | "high"; aspect?: number }} />
  </>
);
