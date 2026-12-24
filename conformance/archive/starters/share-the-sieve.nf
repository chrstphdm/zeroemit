include { SIEVE } from './modules/sieve'

workflow prepare {
    take:
    files
    main:
    labelled = files.map { f -> [[id: 'A01'], f] }
    emit:
    readings = labelled
}

workflow {
    batch = prepare(channel.fromPath('map/tiles/*.json'))
    SIEVE(batch.readings).view { meta, f -> "${meta.id}: ${new groovy.json.JsonSlurper().parseText(f.text).pollutants.plastics}" }
}
