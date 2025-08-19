import React from "react";
import { ProjectsEmptyState } from "../ui/EmptyState";

interface ProjectsEmptyProps {
  onCreateProject: () => void;
}

export const ProjectsEmpty: React.FC<ProjectsEmptyProps> = ({
  onCreateProject,
}) => {
  return <ProjectsEmptyState onCreateProject={onCreateProject} />;
};
