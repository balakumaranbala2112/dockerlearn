import type { ComponentType } from 'react';
import { DockerArchitectureSvg } from './DockerArchitectureSvg';
import { ImageLayersCowSvg } from './ImageLayersCowSvg';
import { ContainerVsVmSvg } from './ContainerVsVmSvg';
import { BuildPipelineSvg } from './BuildPipelineSvg';
import { RegistryPushPullSvg } from './RegistryPushPullSvg';
import { ContainerLifecycleSvg } from './ContainerLifecycleSvg';
import { NamespacesCgroupsSvg } from './NamespacesCgroupsSvg';
import { PortMappingSvg } from './PortMappingSvg';
import { BridgeVsDnsSvg } from './BridgeVsDnsSvg';
import { NetworkModesSvg } from './NetworkModesSvg';
import { StorageMountsSvg } from './StorageMountsSvg';
import { MultiStageBuildSvg } from './MultiStageBuildSvg';
import { ComposeStartupSvg } from './ComposeStartupSvg';
import { HealthcheckLifecycleSvg } from './HealthcheckLifecycleSvg';
import { CicdPipelineSvg } from './CicdPipelineSvg';

export const CUSTOM_ILLUSTRATION_COMPONENTS: Record<string, ComponentType> = {
  'docker-architecture': DockerArchitectureSvg,
  'docker-image-layers': ImageLayersCowSvg,
  'container-vs-vm': ContainerVsVmSvg,
  'image-build-process': BuildPipelineSvg,
  'docker-hub-workflow': RegistryPushPullSvg,
  'container-lifecycle-cycle': ContainerLifecycleSvg,
  'container-isolation': NamespacesCgroupsSvg,
  'port-mapping': PortMappingSvg,
  'bridge-dns': BridgeVsDnsSvg,
  'docker-networking': NetworkModesSvg,
  'storage-mounts': StorageMountsSvg,
  'multi-stage-build': MultiStageBuildSvg,
  'compose-startup': ComposeStartupSvg,
  'healthcheck-lifecycle': HealthcheckLifecycleSvg,
  'cicd-docker-pipeline': CicdPipelineSvg,
};
