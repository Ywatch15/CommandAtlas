// nodes/index.js — registry: command id → 3D node component.
// Import individual files if you only need one, or this map to render the full graph.
import BashNode from './BashNode.jsx';
import BgNode from './BgNode.jsx';
import BindNode from './BindNode.jsx';
import CdNode from './CdNode.jsx';
import EvalNode from './EvalNode.jsx';
import ExecNode from './ExecNode.jsx';
import FgNode from './FgNode.jsx';
import JobsNode from './JobsNode.jsx';
import PwdNode from './PwdNode.jsx';
import SetNode from './SetNode.jsx';
import ShoptNode from './ShoptNode.jsx';
import SourceNode from './SourceNode.jsx';
import TypeNode from './TypeNode.jsx';
import WhichNode from './WhichNode.jsx';

export const NODE_COMPONENTS = {
  bash: BashNode,
  bg: BgNode,
  bind: BindNode,
  cd: CdNode,
  eval: EvalNode,
  exec: ExecNode,
  fg: FgNode,
  jobs: JobsNode,
  pwd: PwdNode,
  set: SetNode,
  shopt: ShoptNode,
  source: SourceNode,
  type: TypeNode,
  which: WhichNode,
};

export {
  BashNode,
  BgNode,
  BindNode,
  CdNode,
  EvalNode,
  ExecNode,
  FgNode,
  JobsNode,
  PwdNode,
  SetNode,
  ShoptNode,
  SourceNode,
  TypeNode,
  WhichNode,
};
