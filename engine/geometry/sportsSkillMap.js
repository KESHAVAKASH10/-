/**
 * Interactive Sports Skill Map Graph (React Flow compatible)
 * Links observable movement skills -> suggested sports -> next-week drills.
 * Note: Framed as interest-led exploration, not definitive talent prediction.
 */

export const SKILL_MAP_NODES = [
  // Observable Skills (Left column)
  {
    id: 'skill-strength',
    position: { x: 0, y: 0 },
    data: { label: 'Upper Body Strength (Push-ups)', exercise: 'pushup' },
    type: 'input',
  },
  {
    id: 'skill-pull',
    position: { x: 0, y: 120 },
    data: { label: 'Pull Strength (Pull-ups)', exercise: 'pullup' },
    type: 'input',
  },
  {
    id: 'skill-power',
    position: { x: 0, y: 240 },
    data: { label: 'Explosive Power (Vertical Jump)', exercise: 'jump' },
    type: 'input',
  },
  {
    id: 'skill-legs',
    position: { x: 0, y: 360 },
    data: { label: 'Leg Endurance (Squats)', exercise: 'squat' },
    type: 'input',
  },

  // Suggested Sports (Middle column)
  { id: 'sport-basketball', position: { x: 300, y: 120 }, data: { label: 'Basketball' } },
  { id: 'sport-volleyball', position: { x: 300, y: 240 }, data: { label: 'Volleyball' } },
  { id: 'sport-kabaddi', position: { x: 300, y: 360 }, data: { label: 'Kabaddi / Track' } },

  // Next-Week Drills (Right column)
  { id: 'drill-plank', position: { x: 600, y: 0 }, data: { label: 'Planks (Fix sagging hips)' }, type: 'output' },
  { id: 'drill-deadhang', position: { x: 600, y: 120 }, data: { label: 'Dead Hangs (Build pull strength)' }, type: 'output' },
  { id: 'drill-boxjump', position: { x: 600, y: 240 }, data: { label: 'Jump Squats (Build power)' }, type: 'output' },
];

export const SKILL_MAP_EDGES = [
  { id: 'e1', source: 'skill-strength', target: 'sport-basketball', animated: true },
  { id: 'e2', source: 'skill-power', target: 'sport-basketball', animated: true },
  { id: 'e3', source: 'skill-power', target: 'sport-volleyball', animated: true },
  { id: 'e4', source: 'skill-legs', target: 'sport-kabaddi', animated: true },
  { id: 'e5', source: 'skill-pull', target: 'sport-kabaddi' },
  { id: 'e6', source: 'skill-strength', target: 'drill-plank' },
  { id: 'e7', source: 'skill-pull', target: 'drill-deadhang' },
  { id: 'e8', source: 'skill-power', target: 'drill-boxjump' },
];

/**
 * Highlights nodes connected to the exercise in Member 2's analysis JSON.
 * @param {object} analysis - Member 2's JSON output
 * @returns {{ nodes: Array, edges: Array }} Highlighted React Flow graph
 */
export function buildHighlightedSkillMap(analysis) {
  const activeExercise = analysis?.exercise?.toLowerCase() || '';

  const activeNodeIds = new Set(
    SKILL_MAP_NODES.filter((n) => n.data?.exercise === activeExercise).map((n) => n.id)
  );

  // Include directly connected sports and drills
  const activeEdgeIds = new Set();
  for (const edge of SKILL_MAP_EDGES) {
    if (activeNodeIds.has(edge.source)) {
      activeEdgeIds.add(edge.id);
      activeNodeIds.add(edge.target);
    }
  }

  const nodes = SKILL_MAP_NODES.map((node) => ({
    ...node,
    data: {
      ...node.data,
      highlighted: activeNodeIds.has(node.id),
    },
  }));

  const edges = SKILL_MAP_EDGES.map((edge) => ({
    ...edge,
    animated: activeEdgeIds.has(edge.id),
  }));

  return { nodes, edges };
}