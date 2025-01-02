import PlaneNode from './PlaneNode.jsx';
import AdvancedDisplacementNode from './AdvancedDisplacementNode.jsx';
import SmoothNode from './SmoothNode.jsx';
import OutputNode from './OutputNode.jsx';

const NodeTypes = {
  planeNode: PlaneNode,
  advancedDisplacementNode: AdvancedDisplacementNode,
  smoothNode: SmoothNode,
  outputNode: OutputNode,
};
console.log({ PlaneNode, AdvancedDisplacementNode, SmoothNode, OutputNode });

export default NodeTypes;
