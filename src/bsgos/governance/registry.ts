import scope from './bees-scope.json'
import execution from './bees-execution.json'
import coordination from './blcp.json'
import manifest from './manifest.json'

export const BEES = [...scope, ...execution]
export const BLCP = coordination
export const POLICY_MANIFEST = manifest
export const RULES = [...BEES, ...BLCP]
export const ruleById = (id: string) => RULES.find(rule => rule.id === id)
