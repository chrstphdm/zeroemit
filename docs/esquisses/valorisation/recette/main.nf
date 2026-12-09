include { CULTURE } from './modules/culture.nf'
include { FIX } from './modules/fix.nf'

workflow CULTIVATE {
    take:
    catalogue
    target

    main:
    agent = catalogue
        .splitCsv(header: true)
        .filter { row -> row.target == target }
    culture = CULTURE(agent).first()

    emit:
    culture = culture
}

workflow {
    main:
    tiles = channel.fromPath('map/tiles/*.json')
    CULTIVATE(channel.fromPath('agents.csv'), 'metals')
    fixed = FIX(tiles, CULTIVATE.out.culture)

    publish:
    fixed = fixed
}

output {
    fixed {
        index {
            path 'fixed.json'
        }
    }
}
