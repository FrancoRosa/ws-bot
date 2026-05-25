import { createBot, createProvider, createFlow, addKeyword, utils } from '@builderbot/bot'
import { MemoryDB as Database } from '@builderbot/bot'
import { BaileysProvider as Provider } from '@builderbot/provider-baileys'
import flow  from './content'
console.log({flow})
const forceOptions = async (ctx, { fallBack, flowDynamic }) => {
  let options = ["si", "sí", "sì", "no"];
  if (!options.includes(ctx.body.toLowerCase())) {
    await flowDynamic("Por favor, responde una de las siguientes opciones");
    return fallBack();
  }
};

const PORT = process.env.PORT ?? 3008



const C3 = addKeyword(flow.C3.keyword).addAnswer(flow.C3.answers);
const C9 = addKeyword(flow.C9.keyword).addAnswer(flow.C9.answers);

const C11 = addKeyword(flow.C11.keyword).addAnswer(flow.C11.answers);
const C10 = addKeyword(flow.C10.keyword)
  .addAnswer(flow.C10.answers)
  .addAnswer(flow.options.answers, { capture: true }, forceOptions, [C11, C3]);
const C8 = addKeyword(flow.C8.keyword)
  .addAnswer(flow.C8.answers)
  .addAnswer(flow.options.answers, { capture: true }, forceOptions, [C10, C3]);
const C7 = addKeyword(flow.C7.keyword)
  .addAnswer(flow.C7.answers)
  .addAnswer(flow.options.answers, { capture: true }, forceOptions, [C9, C3]);
const C6 = addKeyword(flow.C6.keyword)
  .addAnswer(flow.C6.answers)
  .addAnswer(flow.options.answers, { capture: true }, forceOptions, [C8, C3]);
const C5 = addKeyword(flow.C5.keyword)
  .addAnswer(flow.C5.answers)
  .addAnswer(flow.options.answers, { capture: true }, forceOptions, [C7, C3]);

const C2 = addKeyword(flow.C2.keyword)
  .addAnswer(
    flow.C2.answers,
    { capture: true },
    async (ctx, { flowDynamic, state }) => {
      let name = ctx.body;
      await flowDynamic(flow.C4i.answers.replace("[Nombre]", name));
    },
  )

  .addAnswer(flow.C4.answers)
  .addAnswer(flow.options.answers, { capture: true }, forceOptions, [C5, C6]);

const C1 = addKeyword(flow.C1.keyword)
  .addAnswer(flow.C1.answers)
  .addAnswer(flow.options.answers, { capture: true }, forceOptions, [C2, C3]);



const main = async () => {
    const adapterFlow = createFlow([C1])
    
    // If you experience ERRO AUTH issues, check the latest WhatsApp version at:
    // https://wppconnect.io/whatsapp-versions/
    // Example: version "2.3000.1035824857-alpha" -> [2, 3000, 1035824857]
    const adapterProvider = createProvider(Provider, 
		{ version: [2, 3000, 1035824857] } 
	)
    const adapterDB = new Database()

    const { handleCtx, httpServer } = await createBot({
        flow: adapterFlow,
        provider: adapterProvider,
        database: adapterDB,
    })

    adapterProvider.server.post(
        '/v1/messages',
        handleCtx(async (bot, req, res) => {
            const { number, message, urlMedia } = req.body
            await bot.sendMessage(number, message, { media: urlMedia ?? null })
            return res.end('sended')
        })
    )

    adapterProvider.server.post(
        '/v1/register',
        handleCtx(async (bot, req, res) => {
            const { number, name } = req.body
            await bot.dispatch('REGISTER_FLOW', { from: number, name })
            return res.end('trigger')
        })
    )

    adapterProvider.server.post(
        '/v1/samples',
        handleCtx(async (bot, req, res) => {
            const { number, name } = req.body
            await bot.dispatch('SAMPLES', { from: number, name })
            return res.end('trigger')
        })
    )

    adapterProvider.server.post(
        '/v1/blacklist',
        handleCtx(async (bot, req, res) => {
            const { number, intent } = req.body
            if (intent === 'remove') bot.blacklist.remove(number)
            if (intent === 'add') bot.blacklist.add(number)

            res.writeHead(200, { 'Content-Type': 'application/json' })
            return res.end(JSON.stringify({ status: 'ok', number, intent }))
        })
    )

    adapterProvider.server.get(
        '/v1/blacklist/list',
        handleCtx(async (bot, req, res) => {
            const blacklist = bot.blacklist.getList()
            res.writeHead(200, { 'Content-Type': 'application/json' })
            return res.end(JSON.stringify({ status: 'ok', blacklist }))
        })
    )

    httpServer(+PORT)
}

main()
