import { ObjectId } from 'mongodb'
import { AuthenticatedUser } from './auth'

export const buildOrganizationFilter = (user: AuthenticatedUser, baseFilter: Record<string, any> = {}) => {
  if (!user.organizationId) {
    return baseFilter
  }
  return {
    ...baseFilter,
    organizationId: new ObjectId(user.organizationId)
  }
}

export const attachOrganization = <T extends Record<string, any>>(user: AuthenticatedUser, payload: T) => {
  if (!user.organizationId) {
    return payload
  }
  return {
    ...payload,
    organizationId: new ObjectId(user.organizationId)
  }
}

