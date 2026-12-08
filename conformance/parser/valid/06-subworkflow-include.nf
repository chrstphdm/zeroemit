include { TREAT } from './modules/treat'

workflow CLEAN_ZONE {
    take:
    tiles

    main:
    TREAT(tiles)
    treated = TREAT.out.treated

    emit:
    treated = treated
}

workflow {
    CLEAN_ZONE(channel.fromPath('map/tiles/*.json').map { f -> [f.baseName, f] })
    CLEAN_ZONE.out.treated.view()
}
