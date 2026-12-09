include { EXTRACT } from './modules/extract.nf'
include { FORGE } from './modules/forge.nf'
include { REACT } from './modules/react.nf'

workflow MAKE_CATALYST {
    take:
    readings

    main:
    metals = EXTRACT(readings)
    catalyst = FORGE(metals.collect())

    emit:
    catalyst = catalyst
}

workflow {
    main:
    tiles = channel.fromPath('map/tiles/*.json')
    MAKE_CATALYST(tiles.filter { f -> f.text.contains('metals') })
    treated = REACT(tiles, MAKE_CATALYST.out.catalyst)

    publish:
    treated = treated
}

output {
    treated {
        index {
            path 'treated.json'
        }
    }
}
