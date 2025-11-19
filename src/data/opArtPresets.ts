
import { NodeState } from '../types/index.ts';

export const opArtPresets: { [key: string]: NodeState } = {
  'starter': {
    nodes: [
      {
        id: 'radial-1', type: 'radialArcs', position: { x: 100, y: 100 },
        data: { label: 'Radial Arcs', inputs: { count: 60, radius: 120, innerRadius: 10, strokeWidth: 2, jitter: 0.05, startAngle: 0, endAngle: 360, color: '#f0f6fc' }, outputs: { svgOutput: null }, processing: false, status: 'Ready', isError: false }
      },
      {
        id: 'preview-1', type: 'imagePreview', position: { x: 500, y: 150 },
        data: { label: 'Preview', inputs: { imageToPreview: null }, outputs: {}, processing: false, status: 'Ready', isError: false }
      }
    ],
    edges: [
      { id: 'e1', source: 'radial-1', sourceHandle: 'svgOutput', target: 'preview-1', targetHandle: 'imageToPreview' }
    ]
  },
  'grid': {
    nodes: [
      {
        id: 'grid-1', type: 'patternGenerator', position: { x: 100, y: 100 },
        data: { 
            label: 'International Grid', 
            inputs: { 
                prompt: '', layoutType: 'grid', rows: 8, columns: 8, elementSize: 40, 
                spacingX: 10, spacingY: 10, offsetX: 0, offsetY: 0, offsetPattern: 'none', offsetAmount: 0, 
                rotation: 0, randomness: 0, fillColor: 'transparent', strokeColor: '#f0f6fc', strokeWidth: 1, opacity: 1, shapeType: 'square' 
            }, 
            outputs: { generatedImage: null }, processing: false, status: 'Ready', isError: false 
        }
      },
      {
        id: 'preview-grid', type: 'imagePreview', position: { x: 500, y: 150 },
        data: { label: 'Preview', inputs: { imageToPreview: null }, outputs: {}, processing: false, status: 'Ready', isError: false }
      }
    ],
    edges: [
      { id: 'e-grid', source: 'grid-1', sourceHandle: 'generatedImage', target: 'preview-grid', targetHandle: 'imageToPreview' }
    ]
  },
  'kinetic': {
    nodes: [
      {
        id: 'diag-1', type: 'diagonalDensity', position: { x: 50, y: 100 },
        data: { label: 'Layer 1 (Diag)', inputs: { density: 30, angle: 45, thicknessMin: 1, thicknessMax: 3, gap: 10, width: 300, height: 300, color: '#f0f6fc' }, outputs: { svgOutput: null }, processing: false, status: 'Ready', isError: false }
      },
       {
        id: 'preview-kin', type: 'imagePreview', position: { x: 450, y: 150 },
        data: { label: 'Preview', inputs: { imageToPreview: null }, outputs: {}, processing: false, status: 'Ready', isError: false }
      }
    ],
    edges: [
        { id: 'e-kin', source: 'diag-1', sourceHandle: 'svgOutput', target: 'preview-kin', targetHandle: 'imageToPreview' }
    ]
  },
  'diagonal': {
    nodes: [
      {
        id: 'diag-rhythm', type: 'diagonalDensity', position: { x: 100, y: 100 },
        data: { label: 'Diagonal Rhythm', inputs: { density: 40, angle: 135, thicknessMin: 0.5, thicknessMax: 8, gap: 5, width: 300, height: 300, color: '#f0f6fc' }, outputs: { svgOutput: null }, processing: false, status: 'Ready', isError: false }
      },
      {
        id: 'preview-diag', type: 'imagePreview', position: { x: 500, y: 150 },
        data: { label: 'Preview', inputs: { imageToPreview: null }, outputs: {}, processing: false, status: 'Ready', isError: false }
      }
    ],
    edges: [
      { id: 'e-diag', source: 'diag-rhythm', sourceHandle: 'svgOutput', target: 'preview-diag', targetHandle: 'imageToPreview' }
    ]
  },
  'checkerboard': {
    nodes: [
        {
            id: 'check-1', type: 'patternGenerator', position: { x: 100, y: 100 },
            data: { 
                label: 'Checkerboard Fade', 
                inputs: { 
                    prompt: '', layoutType: 'grid', rows: 10, columns: 10, elementSize: 25, 
                    spacingX: 0, spacingY: 0, offsetX: 0, offsetY: 0, offsetPattern: 'checkerboard', offsetAmount: 0, 
                    rotation: 45, randomness: 0, fillColor: '#f0f6fc', strokeColor: 'transparent', strokeWidth: 0, opacity: 0.8, shapeType: 'square' 
                }, 
                outputs: { generatedImage: null }, processing: false, status: 'Ready', isError: false 
            }
        },
        {
            id: 'preview-check', type: 'imagePreview', position: { x: 500, y: 150 },
            data: { label: 'Preview', inputs: { imageToPreview: null }, outputs: {}, processing: false, status: 'Ready', isError: false }
        }
    ],
    edges: [
        { id: 'e-check', source: 'check-1', sourceHandle: 'generatedImage', target: 'preview-check', targetHandle: 'imageToPreview' }
    ]
  },
  'radial_exp': {
      nodes: [
          {
              id: 'rad-exp-1', type: 'patternGenerator', position: { x: 100, y: 100 },
              data: { 
                  label: 'Radial Expansion', 
                  inputs: { 
                      prompt: '', layoutType: 'radial', radialRings: 8, radialElementsPerRing: 12, radialStartAngle: 0, radialRingSpacing: 30,
                      elementSize: 15, rotation: 0, randomness: 0, fillColor: 'transparent', strokeColor: '#f0f6fc', strokeWidth: 2, opacity: 1, shapeType: 'circle' 
                  }, 
                  outputs: { generatedImage: null }, processing: false, status: 'Ready', isError: false 
              }
          },
          {
              id: 'preview-rad', type: 'imagePreview', position: { x: 500, y: 150 },
              data: { label: 'Preview', inputs: { imageToPreview: null }, outputs: {}, processing: false, status: 'Ready', isError: false }
          }
      ],
      edges: [
          { id: 'e-rad', source: 'rad-exp-1', sourceHandle: 'generatedImage', target: 'preview-rad', targetHandle: 'imageToPreview' }
      ]
  },
  'typography': {
      nodes: [
          {
              id: 'prompt-typo', type: 'textPrompt', position: { x: 50, y: 100 },
              data: { label: 'Typography Prompt', inputs: { prompt: 'Swiss style poster, Helvetica font, bold typography, large letters "ABC" overlapping, black and white, high contrast', receivedPrompt: null, stylePreset: 'International Typographic Style, Minimalist, Grid-based, Helvetica' }, outputs: { prompt: 'Swiss style poster, Helvetica font, bold typography, large letters "ABC" overlapping, black and white, high contrast' }, processing: false, status: 'Ready', isError: false }
          },
          {
              id: 'img-typo', type: 'imageGeneration', position: { x: 400, y: 50 },
              data: { label: 'Generate Poster', inputs: { prompt: null, aspectRatio: '9:16' }, outputs: { generatedImage: null }, processing: false, status: 'Ready', isError: false }
          }
      ],
      edges: [
          { id: 'e-typo', source: 'prompt-typo', sourceHandle: 'prompt', target: 'img-typo', targetHandle: 'prompt' }
      ]
  },
  'bauhaus': {
      nodes: [
        {
            id: 'bau-1', type: 'patternGenerator', position: { x: 100, y: 100 },
            data: { 
                label: 'Bauhaus Geo', 
                inputs: { 
                    prompt: '', layoutType: 'grid', rows: 5, columns: 5, elementSize: 40, 
                    spacingX: 20, spacingY: 20, offsetX: 0, offsetY: 0, offsetPattern: 'columnShift', offsetAmount: 20, 
                    rotation: 0, randomness: 0, fillColor: '#ef4444', strokeColor: 'transparent', strokeWidth: 0, opacity: 0.9, shapeType: 'triangle' 
                }, 
                outputs: { generatedImage: null }, processing: false, status: 'Ready', isError: false 
            }
        },
        {
            id: 'preview-bau', type: 'imagePreview', position: { x: 500, y: 150 },
            data: { label: 'Preview', inputs: { imageToPreview: null }, outputs: {}, processing: false, status: 'Ready', isError: false }
        }
      ],
      edges: [
          { id: 'e-bau', source: 'bau-1', sourceHandle: 'generatedImage', target: 'preview-bau', targetHandle: 'imageToPreview' }
      ]
  },
  'sphere': {
      nodes: [
        {
            id: 'sphere-1', type: 'radialArcs', position: { x: 100, y: 100 },
            data: { label: 'Optical Sphere', inputs: { count: 80, radius: 140, innerRadius: 0, strokeWidth: 1, jitter: 0, startAngle: 0, endAngle: 360, color: '#f0f6fc' }, outputs: { svgOutput: null }, processing: false, status: 'Ready', isError: false }
        },
        {
            id: 'preview-sph', type: 'imagePreview', position: { x: 500, y: 150 },
            data: { label: 'Preview', inputs: { imageToPreview: null }, outputs: {}, processing: false, status: 'Ready', isError: false }
        }
      ],
      edges: [
          { id: 'e-sph', source: 'sphere-1', sourceHandle: 'svgOutput', target: 'preview-sph', targetHandle: 'imageToPreview' }
      ]
  },
  'glitch': {
      nodes: [
          {
              id: 'glitch-prompt', type: 'textPrompt', position: { x: 50, y: 100 },
              data: { label: 'Glitch Prompt', inputs: { prompt: 'Digital noise, pixel sorting, glitch art texture, black and white static, datamosh', receivedPrompt: null, stylePreset: 'Vaporwave, Neon, Glitch, 90s aesthetic' }, outputs: { prompt: 'Digital noise, pixel sorting, glitch art texture, black and white static, datamosh' }, processing: false, status: 'Ready', isError: false }
          },
          {
              id: 'img-glitch', type: 'imageGeneration', position: { x: 400, y: 50 },
              data: { label: 'Generate Glitch', inputs: { prompt: null, aspectRatio: '16:9' }, outputs: { generatedImage: null }, processing: false, status: 'Ready', isError: false }
          }
      ],
      edges: [
          { id: 'e-glitch', source: 'glitch-prompt', sourceHandle: 'prompt', target: 'img-glitch', targetHandle: 'prompt' }
      ]
  }
};
