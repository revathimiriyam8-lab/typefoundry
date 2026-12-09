import React, { useState, useMemo } from 'react';
import { Plus, Trash2, Layers } from 'lucide-react';
import type { FontProject, FontStyleVariant, VariableAxis } from '../types/font.ts';
import { contoursToSvgPath, createId, transformContours } from '../engine/bezier.ts';
import { deriveStyleGlyphs } from '../engine/starterProjects.ts';

interface VariableStudioProps {
  project: FontProject;
  style: FontStyleVariant;
  onUpdateProject: (proj: FontProject) => void;
}

export const VariableStudio: React.FC<VariableStudioProps> = ({
  project,
  style,
  onUpdateProject,
}) => {
  const [sampleWord, setSampleWord] = useState('Hamburgefonstiv');
  const [weightVal, setWeightVal] = useState(style.weightClass || 400);
  const [widthVal, setWidthVal] = useState(100);
  const [slantVal, setSlantVal] = useState(style.italicAngle || 0);
  const [customTag, setCustomTag] = useState('OPSZ');
  const [customName, setCustomName] = useState('Optical Size');
  const [customMin, setCustomMin] = useState(8);
  const [customMax, setCustomMax] = useState(72);
  const [instanceNotice, setInstanceNotice] = useState<string | null>(null);

  const wghtAxis = project.axes.find((a) => a.tag === 'wght') || {
    tag: 'wght',
    name: 'Weight',
    min: 100,
    defaultValue: 400,
    max: 900,
  };
  const wdthAxis = project.axes.find((a) => a.tag === 'wdth') || {
    tag: 'wdth',
    name: 'Width',
    min: 75,
    defaultValue: 100,
    max: 125,
  };
  const slntAxis = project.axes.find((a) => a.tag === 'slnt') || {
    tag: 'slnt',
    name: 'Slant',
    min: -16,
    defaultValue: 0,
    max: 0,
  };

  // Parametric vector preview transform
  const weightOffset = ((weightVal - (style.weightClass || 400)) / 100) * 7.5;
  const scaleX = widthVal / 100;
  const slantDeg = -slantVal;

  const renderedGlyphs = useMemo(() => {
    const chars = [...sampleWord];
    let xCursor = 40;
    const asc = project.metrics.ascender || 800;
    const baselineY = asc + 100;
    const paths: Array<{ key: string; d: string; x: number }> = [];

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const g = style.glyphs[String(ch.codePointAt(0))];
      if (!g) {
        xCursor += Math.round(420 * scaleX);
        continue;
      }
      const morphed = transformContours(g.contours, {
        weightOffset,
        scaleX,
        slantDeg,
        pivotY: 250,
      });
      paths.push({
        key: `${i}-${ch}`,
        d: contoursToSvgPath(morphed, baselineY),
        x: xCursor,
      });
      xCursor += Math.max(140, Math.round(g.advanceWidth * scaleX + weightOffset * 1.4));
    }

    return {
      paths,
      totalWidth: Math.max(xCursor + 80, 900),
      viewHeight: asc - (project.metrics.descender || -200) + 200,
      baselineY,
    };
  }, [sampleWord, style.glyphs, weightOffset, scaleX, slantDeg, project.metrics]);

  const handleUpdateAxis = (tag: string, patch: Partial<VariableAxis>) => {
    onUpdateProject({
      ...project,
      axes: project.axes.map((a) => (a.tag === tag ? { ...a, ...patch } : a)),
    });
  };

  const handleAddCustomAxis = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTag = customTag.trim().slice(0, 4).padEnd(4, 'X');
    if (project.axes.some((a) => a.tag === cleanTag)) return;
    onUpdateProject({
      ...project,
      axes: [
        ...project.axes,
        {
          tag: cleanTag,
          name: customName.trim() || cleanTag,
          min: customMin,
          defaultValue: Math.round((customMin + customMax) / 2),
          max: customMax,
        },
      ],
    });
  };

  const handleFreezeInstanceAsStyle = () => {
    const label = `Instance W${weightVal}${widthVal !== 100 ? ` Wd${widthVal}` : ''}${slantVal !== 0 ? ` S${slantVal}` : ''}`;
    const glyphs = deriveStyleGlyphs(style.glyphs, {
      weightOffset,
      scaleX,
