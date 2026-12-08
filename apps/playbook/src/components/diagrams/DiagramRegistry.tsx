import type { DiagramKey } from '../../types/playbook';
import { SystemTopologyDiagram } from './SystemTopologyDiagram';
import { PresignedUploadDiagram } from './PresignedUploadDiagram';
import { CacheAsideDiagram } from './CacheAsideDiagram';
import { MultiStageDockerDiagram } from './MultiStageDockerDiagram';
import { NginxProxyDiagram } from './NginxProxyDiagram';
import { ComposeNetworkDiagram } from './ComposeNetworkDiagram';
import { CiCdPipelineDiagram } from './CiCdPipelineDiagram';

interface DiagramRegistryProps {
  diagram: DiagramKey;
}

export function DiagramRegistry({ diagram }: DiagramRegistryProps) {
  switch (diagram) {
    case 'system-topology':
      return <SystemTopologyDiagram />;
    case 'presigned-upload':
      return <PresignedUploadDiagram />;
    case 'cache-aside':
      return <CacheAsideDiagram />;
    case 'multi-stage-docker':
      return <MultiStageDockerDiagram />;
    case 'nginx-proxy':
      return <NginxProxyDiagram />;
    case 'compose-network':
      return <ComposeNetworkDiagram />;
    case 'cicd-pipeline':
      return <CiCdPipelineDiagram />;
  }
}
