export default async function (_fastify, _opts) {
  // Add your routes here. Every route registered this way automatically gets
  // the Salesforce preHandler from ../plugins/heroku-applink.js, which decodes
  // x-client-context onto request.invocationContext. For example:
  //
  // fastify.get('/hello', async function (request, _reply) {
  //   const { org, user, credentials } = request.invocationContext;
  //   // Call Salesforce with org.domainUrl and credentials?.accessToken.
  //   return { orgId: org.id, username: user.username };
  // });
}
